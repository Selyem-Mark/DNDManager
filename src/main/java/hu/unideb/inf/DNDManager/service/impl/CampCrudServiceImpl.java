package hu.unideb.inf.DNDManager.service.impl;

import hu.unideb.inf.DNDManager.data.entity.CampEntity;
import hu.unideb.inf.DNDManager.data.entity.LocationEntity;
import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import hu.unideb.inf.DNDManager.data.repository.CampCharacterRepository; // igazítsd a saját névhez
import hu.unideb.inf.DNDManager.data.repository.CampRepository;
import hu.unideb.inf.DNDManager.data.repository.LocationRepository;
import hu.unideb.inf.DNDManager.data.repository.UserRepository;
import hu.unideb.inf.DNDManager.service.CampCrudService;
import hu.unideb.inf.DNDManager.service.dto.CampCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CampResponse;
import hu.unideb.inf.DNDManager.service.dto.CampUpdateRequest;
import hu.unideb.inf.DNDManager.service.exeption.BadRequestException;
import hu.unideb.inf.DNDManager.service.exeption.ConflictException;
import hu.unideb.inf.DNDManager.service.exeption.ResourceNotFoundException;
import hu.unideb.inf.DNDManager.service.mapper.CampMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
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
public class CampCrudServiceImpl implements CampCrudService {
    private static final Set<String> CAN_BE_SORTED = Set.of("id", "name", "status", "sessionNumber", "campStart");

    private final CurrentUserService currentUserService;
    private final CampRepository campRepository;
    private final CampCharacterRepository campCharacterRepository; // igazítsd a saját névhez
    private final UserRepository userRepository;
    private final LocationRepository locationRepository;
    private final CampMapper campMapper;

    private UserEntity resolveDm(Long dmId) {
        return userRepository.findById(dmId)
                .orElseThrow(() -> new ResourceNotFoundException("DM user not found"));
    }

    private LocationEntity resolveLocation(Long locationId) {
        if (locationId == null) {
            return null;
        }
        return locationRepository.findById(locationId)
                .orElseThrow(() -> new ResourceNotFoundException("Location not found"));
    }

    private CampEntity findEntityById(Long id) {
        return campRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Campaign not found"));
    }

    @Override
    @Transactional
    public CampResponse save(CampCreateRequest request) {
        if (campRepository.existsByName(request.name())) {
            throw new ConflictException("Campaign name is already in use");
        }
        CampEntity entity = campMapper.toEntity(request);
        entity.setDm(resolveDm(request.dm()));
        entity.setCurrentLocation(resolveLocation(request.currentLocation()));
        return campMapper.toResponse(campRepository.save(entity));
    }

    @Override
    @Transactional
    public CampResponse update(Long id, CampUpdateRequest request) {
        CampEntity entity = findEntityById(id);
        if (!entity.getName().equals(request.name()) && campRepository.existsByName(request.name())) {
            throw new ConflictException("Campaign name is already in use");
        }
        campMapper.updateEntity(request, entity);
        entity.setDm(resolveDm(request.dm()));
        entity.setCurrentLocation(resolveLocation(request.currentLocation()));
        campRepository.flush();
        return campMapper.toResponse(entity);
    }

    @Override
    public CampResponse findById(Long id) {
        return campMapper.toResponse(findEntityById(id));
    }

    private boolean canViewCampInList(CampEntity camp, UserEntity currentUser) {
        if (camp == null || currentUser == null || currentUser.getId() == null) {
            return false;
        }
        if ("ADMIN".equalsIgnoreCase(currentUser.getType())) {
            return true;
        }
        Long userId = currentUser.getId();
        if (camp.getDm() != null && userId.equals(camp.getDm().getId())) {
            return true;
        }
        return campCharacterRepository.findByCampId(camp.getId()).stream()
                .anyMatch(link -> link.getCharacter() != null
                        && link.getCharacter().getUser() != null
                        && userId.equals(link.getCharacter().getUser().getId()));
    }

    @Override
    public Page<CampResponse> findAll(String name, Pageable pageable) {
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

        UserEntity currentUser = currentUserService.getCurrentUser();
        List<CampEntity> candidates = (name == null || name.isBlank())
                ? campRepository.findAll(sort)
                : campRepository.findAllByNameContainingIgnoreCase(name, limited).stream().toList();

        List<CampEntity> visible = candidates.stream()
                .filter(camp -> canViewCampInList(camp, currentUser))
                .toList();

        int start = (int) limited.getOffset();
        if (start >= visible.size()) {
            return new PageImpl<>(List.of(), limited, visible.size());
        }
        int end = Math.min(start + limited.getPageSize(), visible.size());
        List<CampResponse> content = visible.subList(start, end).stream()
                .map(campMapper::toResponse)
                .toList();

        return new PageImpl<>(content, limited, visible.size());
    }

    @Override
    @Transactional
    public void deleteById(Long id) {
        CampEntity entity = findEntityById(id);
        Long ownerId = entity.getDm() != null ? entity.getDm().getId() : null;
        currentUserService.checkOwnerOrAdmin(ownerId);
        campRepository.delete(entity);
    }

    @Override
    @Transactional
    public void deleteAll() {
        campRepository.deleteAll();
    }
}