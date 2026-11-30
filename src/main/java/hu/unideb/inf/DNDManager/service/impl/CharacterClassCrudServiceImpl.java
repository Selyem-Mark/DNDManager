package hu.unideb.inf.DNDManager.service.impl;

import hu.unideb.inf.DNDManager.data.entity.CharacterClassEntity;
import hu.unideb.inf.DNDManager.data.entity.CharacterEntity;
import hu.unideb.inf.DNDManager.data.repository.CharacterClassRepository;
import hu.unideb.inf.DNDManager.data.repository.CharacterRepository;
import hu.unideb.inf.DNDManager.service.CharacterClassCrudService;
import hu.unideb.inf.DNDManager.service.dto.CharacterClassCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CharacterClassResponse;
import hu.unideb.inf.DNDManager.service.dto.CharacterClassUpdateRequest;
import hu.unideb.inf.DNDManager.service.exeption.BadRequestException;
import hu.unideb.inf.DNDManager.service.exeption.ResourceNotFoundException;
import hu.unideb.inf.DNDManager.service.mapper.CharacterClassMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CharacterClassCrudServiceImpl implements CharacterClassCrudService {

    private static final Set<String> CAN_BE_SORTED = Set.of("id", "classname", "level");

    private final CurrentUserService currentUserService;
    private final CharacterClassRepository characterClassRepository;
    private final CharacterRepository characterRepository;
    private final CharacterClassMapper characterClassMapper;

    private CharacterEntity resolveCharacter(Long characterId) {
        return characterRepository.findById(characterId)
                .orElseThrow(() -> new ResourceNotFoundException("Character not found"));
    }

    private CharacterClassEntity findEntityById(Long id) {
        return characterClassRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Character Class not found"));
    }

    @Override
    @Transactional
    public CharacterClassResponse save(CharacterClassCreateRequest request) {
        CharacterClassEntity entity = characterClassMapper.toEntity(request);
        entity.setCharacter(resolveCharacter(request.character()));
        return characterClassMapper.toResponse(characterClassRepository.save(entity));
    }

    @Override
    @Transactional
    public CharacterClassResponse update(Long id, CharacterClassUpdateRequest request) {
        CharacterClassEntity entity = findEntityById(id);
        characterClassMapper.updateEntity(request, entity);
        entity.setCharacter(resolveCharacter(request.character()));
        characterClassRepository.flush();
        return characterClassMapper.toResponse(entity);
    }

    @Override
    public CharacterClassResponse findById(Long id) {
        return characterClassMapper.toResponse(findEntityById(id));
    }

    @Override
    public Page<CharacterClassResponse> findAll(String name, Pageable pageable) {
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
        Page<CharacterClassEntity> page = (name == null || name.isBlank())
                ? characterClassRepository.findAll(limited)
                : characterClassRepository.findAllByClassnameContainingIgnoreCase(name, limited);
        return page.map(characterClassMapper::toResponse);
    }

    @Override
    @Transactional
    public void deleteById(Long id) {
        CharacterClassEntity entity = findEntityById(id);
        Long ownerId = (entity.getCharacter() != null && entity.getCharacter().getUser() != null)
                ? entity.getCharacter().getUser().getId()
                : null;
        currentUserService.checkOwnerOrAdmin(ownerId);
        characterClassRepository.delete(entity);
    }

    @Override
    @Transactional
    public void deleteAll() {
        characterClassRepository.deleteAll();
    }
}
