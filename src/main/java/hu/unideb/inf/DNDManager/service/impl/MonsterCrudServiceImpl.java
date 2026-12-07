package hu.unideb.inf.DNDManager.service.impl;

import hu.unideb.inf.DNDManager.data.entity.MonsterEntity;
import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import hu.unideb.inf.DNDManager.data.repository.MonsterRepository;
import hu.unideb.inf.DNDManager.data.repository.UserRepository;
import hu.unideb.inf.DNDManager.service.MonsterCrudService;
import hu.unideb.inf.DNDManager.service.dto.MonsterCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.MonsterResponse;
import hu.unideb.inf.DNDManager.service.dto.MonsterUpdateRequest;
import hu.unideb.inf.DNDManager.service.exeption.BadRequestException;
import hu.unideb.inf.DNDManager.service.exeption.ResourceNotFoundException;
import hu.unideb.inf.DNDManager.service.exeption.UnchangeableException;
import hu.unideb.inf.DNDManager.service.mapper.MonsterMapper;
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
public class MonsterCrudServiceImpl implements MonsterCrudService {
    private static final Set<String> CAN_BE_SORTED = Set.of("id", "name", "type", "maxHp", "ac", "dl");

    private final CurrentUserService currentUserService;
    private final MonsterRepository monsterRepository;
    private final UserRepository userRepository;
    private final MonsterMapper monsterMapper;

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

    private MonsterEntity findEntityById(Long id) {
        return monsterRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Monster not found"));
    }

    private boolean isTemplate(MonsterEntity entity) {
        return Boolean.TRUE.equals(entity.getIsTemplate());
    }

    @Override
    @Transactional
    public MonsterResponse save(MonsterCreateRequest request) {
        Long targetUserId = request.user() != null ? request.user() : resolveCurrentUserId();
        UserEntity user = resolveUser(targetUserId);
        MonsterEntity entity = monsterMapper.toEntity(request);
        entity.setName(request.name().trim());
        entity.setUser(user);
        entity.setIsTemplate(Boolean.TRUE.equals(request.isTemplate()));
        return monsterMapper.toResponse(monsterRepository.save(entity));
    }

    @Override
    @Transactional
    public MonsterResponse update(Long id, MonsterUpdateRequest request) {
        MonsterEntity entity = findEntityById(id);
        if (isTemplate(entity)) {
            throw new UnchangeableException("Template monster cannot be modified");
        }
        UserEntity user = resolveUser(request.user());
        monsterMapper.updateEntity(request, entity);
        entity.setName(request.name().trim());
        entity.setUser(user);
        if (request.isTemplate() != null) {
            entity.setIsTemplate(request.isTemplate());
        }
        monsterRepository.flush();
        return monsterMapper.toResponse(entity);
    }

    @Override
    public MonsterResponse findById(Long id) {
        return monsterMapper.toResponse(findEntityById(id));
    }

    @Override
    public Page<MonsterResponse> findAll(String name, Pageable pageable) {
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
        Page<MonsterEntity> page = (name == null || name.isBlank())
                ? monsterRepository.findAllByIsTemplateFalseAndUser_Id(currentUserId, limited)
                : monsterRepository.findAllByIsTemplateFalseAndUser_IdAndNameContainingIgnoreCase(
                currentUserId, name.trim(), limited
        );
        return page.map(monsterMapper::toResponse);
    }

    @Override
    public List<MonsterResponse> findAllTemplates() {
        return monsterRepository.findByIsTemplateTrueOrderByNameAsc()
                .stream()
                .map(monsterMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public void deleteById(Long id) {
        MonsterEntity entity = findEntityById(id);
        if (isTemplate(entity)) {
            throw new UnchangeableException("Template monster cannot be deleted");
        }
        Long ownerId = entity.getUser() != null ? entity.getUser().getId() : null;
        currentUserService.checkOwnerOrAdmin(ownerId);
        monsterRepository.delete(entity);
    }

    @Override
    @Transactional
    public void deleteAll() {
        monsterRepository.deleteAllByIsTemplateFalse();
    }
}