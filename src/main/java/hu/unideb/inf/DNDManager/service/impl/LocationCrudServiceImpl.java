package hu.unideb.inf.DNDManager.service.impl;

import hu.unideb.inf.DNDManager.data.entity.LocationEntity;
import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import hu.unideb.inf.DNDManager.data.repository.LocationRepository;
import hu.unideb.inf.DNDManager.data.repository.UserRepository;
import hu.unideb.inf.DNDManager.service.LocationCrudService;
import hu.unideb.inf.DNDManager.service.dto.LocationCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.LocationResponse;
import hu.unideb.inf.DNDManager.service.dto.LocationUpdateRequest;
import hu.unideb.inf.DNDManager.service.exeption.BadRequestException;
import hu.unideb.inf.DNDManager.service.exeption.ResourceNotFoundException;
import hu.unideb.inf.DNDManager.service.exeption.UnchangeableException;
import hu.unideb.inf.DNDManager.service.mapper.LocationMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class LocationCrudServiceImpl implements LocationCrudService {
    private static final Set<String> CAN_BE_SORTED = Set.of("id", "name", "type");

    private final CurrentUserService currentUserService;
    private final LocationRepository locationRepository;
    private final UserRepository userRepository;
    private final LocationMapper locationMapper;

    private UserEntity resolveUser(Long userId) {
        return userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
    }

    private Long resolveCurrentUserId() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getName() == null) {
            throw new BadRequestException("Authenticated user not found");
        }
        UserEntity currentUser = userRepository.findByUsername(auth.getName())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        return currentUser.getId();
    }

    private LocationEntity findEntityById(Long id) {
        return locationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Location not found"));
    }

    private boolean isTemplate(LocationEntity entity) {
        return Boolean.TRUE.equals(entity.getIsTemplate());
    }

    @Override
    @Transactional
    public LocationResponse save(LocationCreateRequest request) {
        Long targetUserId = request.user() != null ? request.user() : resolveCurrentUserId();
        UserEntity user = resolveUser(targetUserId);
        LocationEntity entity = locationMapper.toEntity(request);
        entity.setName(request.name().trim());
        entity.setUser(user);
        entity.setIsTemplate(Boolean.TRUE.equals(request.isTemplate()));
        return locationMapper.toResponse(locationRepository.save(entity));
    }

    @Override
    @Transactional
    public LocationResponse update(Long id, LocationUpdateRequest request) {
        LocationEntity entity = findEntityById(id);
        if (isTemplate(entity)) {
            throw new UnchangeableException("Template location cannot be modified");
        }
        UserEntity user = resolveUser(request.user());
        locationMapper.updateEntity(request, entity);
        entity.setName(request.name().trim());
        entity.setUser(user);
        if (request.isTemplate() != null) {
            entity.setIsTemplate(request.isTemplate());
        }
        locationRepository.flush();
        return locationMapper.toResponse(entity);
    }

    @Override
    public LocationResponse findById(Long id) {
        return locationMapper.toResponse(findEntityById(id));
    }

    @Override
    public Page<LocationResponse> findAll(String name, Pageable pageable) {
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

        Long currentUserId = resolveCurrentUserId();
        Page<LocationEntity> page = (name == null || name.isBlank())
                ? locationRepository.findAllByIsTemplateFalseAndUser_Id(currentUserId, limited)
                : locationRepository.findAllByIsTemplateFalseAndUser_IdAndNameContainingIgnoreCase(
                currentUserId, name.trim(), limited
        );
        return page.map(locationMapper::toResponse);
    }

    @Override
    public List<LocationResponse> findAllTemplates() {
        return locationRepository.findByIsTemplateTrueOrderByNameAsc()
                .stream()
                .map(locationMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public void deleteById(Long id) {
        LocationEntity entity = findEntityById(id);
        if (isTemplate(entity)) {
            throw new UnchangeableException("Template location cannot be deleted");
        }
        Long ownerId = entity.getUser() != null ? entity.getUser().getId() : null;
        currentUserService.checkOwnerOrAdmin(ownerId);
        locationRepository.delete(entity);
    }

    @Override
    @Transactional
    public void deleteAll() {
        locationRepository.deleteAllByIsTemplateFalse();
    }
}