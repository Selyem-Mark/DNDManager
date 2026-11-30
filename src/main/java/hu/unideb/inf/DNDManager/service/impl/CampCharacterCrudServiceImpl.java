package hu.unideb.inf.DNDManager.service.impl;

import hu.unideb.inf.DNDManager.data.entity.CampCharacterEntity;
import hu.unideb.inf.DNDManager.data.entity.CampEntity;
import hu.unideb.inf.DNDManager.data.entity.CharacterEntity;
import hu.unideb.inf.DNDManager.data.repository.CampCharacterRepository;
import hu.unideb.inf.DNDManager.data.repository.CampRepository;
import hu.unideb.inf.DNDManager.data.repository.CharacterRepository;
import hu.unideb.inf.DNDManager.service.CampCharacterCrudService;
import hu.unideb.inf.DNDManager.service.dto.CampCharacterCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CampCharacterResponse;
import hu.unideb.inf.DNDManager.service.dto.CampCharacterUpdateRequest;
import hu.unideb.inf.DNDManager.service.exeption.BadRequestException;
import hu.unideb.inf.DNDManager.service.exeption.ResourceNotFoundException;
import hu.unideb.inf.DNDManager.service.mapper.CampCharacterMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class CampCharacterCrudServiceImpl implements CampCharacterCrudService {
    private static final Set<String> CAN_BE_SORTED = Set.of("id", "status", "joined");

    private final CurrentUserService currentUserService;
    private final CampCharacterRepository campCharacterRepository;
    private final CampRepository campRepository;
    private final CharacterRepository characterRepository;
    private final CampCharacterMapper campCharacterMapper;

    private CampEntity resolveCamp(Long campId) {
        return campRepository.findById(campId)
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found"));
    }

    private CharacterEntity resolveCharacter(Long characterId) {
        return characterRepository.findById(characterId)
                .orElseThrow(() -> new ResourceNotFoundException("Character not found"));
    }

    private CampCharacterEntity findEntityById(Long id) {
        return campCharacterRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Campaign Character not found"));
    }

    @Override
    @Transactional
    public CampCharacterResponse save(CampCharacterCreateRequest request) {
        CampEntity camp = resolveCamp(request.camp());
        CharacterEntity character = resolveCharacter(request.character());

        Long dmId = camp.getDm() != null ? camp.getDm().getId() : null;
        currentUserService.checkOwnerOrAdmin(dmId);

        CampCharacterEntity entity = campCharacterMapper.toEntity(request);
        entity.setCamp(camp);
        entity.setCharacter(character);
        if (entity.getStatus() == null || entity.getStatus().isBlank()) {
            entity.setStatus("PENDING");
        }
        return campCharacterMapper.toResponse(campCharacterRepository.save(entity));
    }

    @Override
    @Transactional
    public CampCharacterResponse update(Long id, CampCharacterUpdateRequest request) {
        CampCharacterEntity entity = findEntityById(id);

        Long ownerId = (entity.getCharacter() != null && entity.getCharacter().getUser() != null)
                ? entity.getCharacter().getUser().getId()
                : null;
        Long dmId = (entity.getCamp() != null && entity.getCamp().getDm() != null)
                ? entity.getCamp().getDm().getId()
                : null;

        // A karakter tulajdonosa, a kampány DM-je vagy ADMIN módosíthatja (pl. elfogadás / elutasítás)
        Long currentUserId = currentUserService.getCurrentUser().getId();
        boolean isOwner = ownerId != null && ownerId.equals(currentUserId);
        boolean isDm = dmId != null && dmId.equals(currentUserId);
        if (!isOwner && !isDm && !"ADMIN".equalsIgnoreCase(currentUserService.getCurrentUser().getType())) {
            currentUserService.checkOwnerOrAdmin(ownerId);
        }

        campCharacterMapper.updateEntity(request, entity);
        entity.setCamp(resolveCamp(request.camp()));
        entity.setCharacter(resolveCharacter(request.character()));

        if ("ACCEPTED".equalsIgnoreCase(entity.getStatus()) && entity.getJoined() == null) {
            entity.setJoined(LocalDate.now());
        }

        campCharacterRepository.flush();
        return campCharacterMapper.toResponse(entity);
    }

    @Override
    public CampCharacterResponse findById(Long id) {
        return campCharacterMapper.toResponse(findEntityById(id));
    }

    @Override
    public Page<CampCharacterResponse> findAll(String name, Pageable pageable) {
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
        Page<CampCharacterEntity> page = (name == null || name.isBlank())
                ? campCharacterRepository.findAll(limited)
                : campCharacterRepository.findAllByStatusContainingIgnoreCase(name, limited);
        return page.map(campCharacterMapper::toResponse);
    }

    @Override
    @Transactional
    public void deleteById(Long id) {
        CampCharacterEntity entity = findEntityById(id);
        Long ownerId = (entity.getCamp() != null && entity.getCamp().getDm() != null)
                ? entity.getCamp().getDm().getId()
                : null;
        currentUserService.checkOwnerOrAdmin(ownerId);
        campCharacterRepository.delete(entity);
    }

    @Override
    @Transactional
    public void deleteAll() {
        campCharacterRepository.deleteAll();
    }
}