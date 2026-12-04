package hu.unideb.inf.DNDManager.service.impl;

import hu.unideb.inf.DNDManager.data.entity.CharacterEntity;
import hu.unideb.inf.DNDManager.data.entity.SpellSlotEntity;
import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import hu.unideb.inf.DNDManager.data.repository.CharacterRepository;
import hu.unideb.inf.DNDManager.data.repository.UserRepository;
import hu.unideb.inf.DNDManager.service.CharacterCrudService;
import hu.unideb.inf.DNDManager.service.dto.CharacterCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CharacterResponse;
import hu.unideb.inf.DNDManager.service.dto.CharacterUpdateRequest;
import hu.unideb.inf.DNDManager.service.dto.SpellSlotResponse;
import hu.unideb.inf.DNDManager.service.exeption.BadRequestException;
import hu.unideb.inf.DNDManager.service.exeption.ResourceNotFoundException;
import hu.unideb.inf.DNDManager.service.mapper.CharacterMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CharacterCrudServiceImpl implements CharacterCrudService {
    private static final Set<String> CAN_BE_SORTED = Set.of("id", "name", "race", "lvl", "ac");

    private final CurrentUserService currentUserService;
    private final CharacterRepository characterRepository;
    private final UserRepository userRepository;
    private final CharacterMapper characterMapper;

    private UserEntity resolveUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private CharacterEntity findEntityById(Long id) {
        return characterRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Character not found"));
    }private void syncSpellSlots(CharacterEntity entity, List<SpellSlotResponse> incomingSlots) {
        entity.getSpellSlots().clear();
        if (incomingSlots == null || incomingSlots.isEmpty()) {
            return;
        }

        for (SpellSlotResponse dto : incomingSlots) {
            if (dto == null || dto.max() == null || dto.max() <= 0) {
                continue;
            }

            int used = dto.used() == null
                    ? 0
                    : Math.max(0, Math.min(dto.used(), dto.max()));

            SpellSlotEntity slotEntity = new SpellSlotEntity();
            slotEntity.setCharacter(entity);
            slotEntity.setLevel(dto.level());
            slotEntity.setMax(dto.max());
            slotEntity.setUsed(used);

            entity.getSpellSlots().add(slotEntity);
        }
    }

    @Override
    @Transactional
    public CharacterResponse save(CharacterCreateRequest request) {
        CharacterEntity entity = characterMapper.toEntity(request);
        if (entity.getLvl() == null) {
            entity.setLvl(1);
        }
        entity.setUser(resolveUser(request.user()));
        syncSpellSlots(entity, request.spellSlots());
        return characterMapper.toResponse(characterRepository.save(entity));
    }

    @Override
    @Transactional
    public CharacterResponse update(Long id, CharacterUpdateRequest request) {
        CharacterEntity entity = findEntityById(id);
        characterMapper.updateEntity(request, entity);
        if (request.lvl() != null) {
            entity.setLvl(request.lvl());
        }
        entity.setUser(resolveUser(request.user()));
        syncSpellSlots(entity, request.spellSlots());
        characterRepository.flush();
        return characterMapper.toResponse(entity);
    }

    @Override
    public CharacterResponse findById(Long id) {
        return characterMapper.toResponse(findEntityById(id));
    }

    @Override
    public Page<CharacterResponse> findAll(String name, Pageable pageable) {
        for (Sort.Order order : pageable.getSort()) {
            if (!CAN_BE_SORTED.contains(order.getProperty())) {
                throw new BadRequestException("Sort property is not supported");
            }
        }
        Sort sort = pageable.getSort();
        if (sort.getOrderFor("id") == null) {
            sort = sort.and(Sort.by("id"));
        }
        Pageable limited = PageRequest.of(
                pageable.getPageNumber(),
                Math.min(pageable.getPageSize(), 100),
                sort
        );
        Page<CharacterEntity> page = (name == null || name.isBlank())
                ? characterRepository.findAll(limited)
                : characterRepository.findAllByNameContainingIgnoreCase(name, limited);
        return page.map(characterMapper::toResponse);
    }

    @Override
    @Transactional
    public void deleteById(Long id) {
        CharacterEntity entity = findEntityById(id);
        Long ownerId = entity.getUser() != null ? entity.getUser().getId() : null;
        currentUserService.checkOwnerOrAdmin(ownerId);
        characterRepository.delete(entity);
    }

    @Override
    @Transactional
    public void deleteAll() {
        characterRepository.deleteAll();
    }
}
