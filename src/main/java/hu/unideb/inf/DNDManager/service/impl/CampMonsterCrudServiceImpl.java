package hu.unideb.inf.DNDManager.service.impl;

import hu.unideb.inf.DNDManager.data.entity.CampEntity;
import hu.unideb.inf.DNDManager.data.entity.CampMonsterEntity;
import hu.unideb.inf.DNDManager.data.entity.MonsterEntity;
import hu.unideb.inf.DNDManager.data.repository.CampMonsterRepository;
import hu.unideb.inf.DNDManager.data.repository.CampRepository;
import hu.unideb.inf.DNDManager.data.repository.MonsterRepository;
import hu.unideb.inf.DNDManager.service.CampMonsterCrudService;
import hu.unideb.inf.DNDManager.service.dto.CampMonsterCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CampMonsterResponse;
import hu.unideb.inf.DNDManager.service.dto.CampMonsterUpdateRequest;
import hu.unideb.inf.DNDManager.service.exeption.BadRequestException;
import hu.unideb.inf.DNDManager.service.exeption.ResourceNotFoundException;
import hu.unideb.inf.DNDManager.service.mapper.CampMonsterMapper;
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
public class CampMonsterCrudServiceImpl implements CampMonsterCrudService {
    private static final Set<String> CAN_BE_SORTED = Set.of("id", "currentHp");

    private final CurrentUserService currentUserService;
    private final CampMonsterRepository campMonsterRepository;
    private final CampRepository campRepository;
    private final MonsterRepository monsterRepository;
    private final CampMonsterMapper campMonsterMapper;

    private CampEntity resolveCamp(Long campId) {
        return campRepository.findById(campId)
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found"));
    }

    private MonsterEntity resolveMonster(Long monsterId) {
        return monsterRepository.findById(monsterId)
                .orElseThrow(() -> new ResourceNotFoundException("Monster not found"));
    }

    private CampMonsterEntity findEntityById(Long id) {
        return campMonsterRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Campaign Monster not found"));
    }

    @Override
    @Transactional
    public CampMonsterResponse save(CampMonsterCreateRequest request) {
        CampMonsterEntity entity = campMonsterMapper.toEntity(request);
        entity.setCamp(resolveCamp(request.camp()));
        entity.setMonster(resolveMonster(request.monster()));
        return campMonsterMapper.toResponse(campMonsterRepository.save(entity));
    }

    @Override
    @Transactional
    public CampMonsterResponse update(Long id, CampMonsterUpdateRequest request) {
        CampMonsterEntity entity = findEntityById(id);
        campMonsterMapper.updateEntity(request, entity);
        entity.setCamp(resolveCamp(request.camp()));
        entity.setMonster(resolveMonster(request.monster()));
        campMonsterRepository.flush();
        return campMonsterMapper.toResponse(entity);
    }

    @Override
    public CampMonsterResponse findById(Long id) {
        return campMonsterMapper.toResponse(findEntityById(id));
    }

    @Override
    public Page<CampMonsterResponse> findAll(Pageable pageable) {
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
        Page<CampMonsterEntity> page = campMonsterRepository.findAll(limited);
        return page.map(campMonsterMapper::toResponse);
    }

    @Override
    @Transactional
    public void deleteById(Long id) {
        CampMonsterEntity entity = findEntityById(id);
        Long ownerId = (entity.getCamp() != null && entity.getCamp().getDm() != null)
                ? entity.getCamp().getDm().getId()
                : null;
        currentUserService.checkOwnerOrAdmin(ownerId);
        campMonsterRepository.delete(entity);
    }

    @Override
    @Transactional
    public void deleteAll() {
        campMonsterRepository.deleteAll();
    }
}
