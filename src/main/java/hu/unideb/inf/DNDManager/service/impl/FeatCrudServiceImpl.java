package hu.unideb.inf.DNDManager.service.impl;

import hu.unideb.inf.DNDManager.data.entity.FeatBonusEntity;
import hu.unideb.inf.DNDManager.data.entity.FeatEntity;
import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import hu.unideb.inf.DNDManager.data.repository.FeatRepository;
import hu.unideb.inf.DNDManager.data.repository.UserRepository;
import hu.unideb.inf.DNDManager.service.FeatCrudService;
import hu.unideb.inf.DNDManager.service.dto.FeatBonusResponse;
import hu.unideb.inf.DNDManager.service.dto.FeatCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.FeatResponse;
import hu.unideb.inf.DNDManager.service.dto.FeatUpdateRequest;
import hu.unideb.inf.DNDManager.service.exeption.BadRequestException;
import hu.unideb.inf.DNDManager.service.exeption.ResourceNotFoundException;
import hu.unideb.inf.DNDManager.service.mapper.FeatMapper;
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
public class FeatCrudServiceImpl implements FeatCrudService {
    private static final Set<String> CAN_BE_SORTED = Set.of("id", "name", "minLevel");

    private final FeatRepository featRepository;
    private final FeatMapper featMapper;
    private final UserRepository userRepository;

    private FeatEntity findEntityById(Long id) {
        return featRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Feat not found"));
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

    private void syncBonuses(FeatEntity entity, List<FeatBonusResponse> incomingBonuses) {
        entity.getBonuses().clear();
        if (incomingBonuses == null || incomingBonuses.isEmpty()) {
            return;
        }

        for (FeatBonusResponse dto : incomingBonuses) {
            if (dto == null) {
                continue;
            }
            String trimmedTarget = dto.target() == null ? "" : dto.target().trim();
            if (trimmedTarget.isBlank() || dto.value() == null) {
                continue;
            }

            FeatBonusEntity bonusEntity = new FeatBonusEntity();
            bonusEntity.setFeat(entity);
            bonusEntity.setTarget(trimmedTarget);
            bonusEntity.setValue(dto.value());
            bonusEntity.setNote(dto.note() != null && !dto.note().isBlank() ? dto.note().trim() : null);

            entity.getBonuses().add(bonusEntity);
        }
    }

    @Override
    @Transactional
    public FeatResponse save(FeatCreateRequest request) {
        FeatEntity entity = featMapper.toEntity(request);
        entity.setName(request.name().trim());
        entity.setIsTemplate(Boolean.TRUE.equals(request.isTemplate()));

        Long targetUserId = request.user() != null ? request.user() : resolveCurrentUserId();
        UserEntity owner = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        entity.setUser(owner);

        entity.setDescription(
                request.description() != null && !request.description().isBlank()
                        ? request.description().trim()
                        : null
        );
        syncBonuses(entity, request.bonuses());
        return featMapper.toResponse(featRepository.save(entity));
    }

    @Override
    @Transactional
    public FeatResponse update(Long id, FeatUpdateRequest request) {
        FeatEntity entity = findEntityById(id);
        featMapper.updateEntity(request, entity);
        entity.setName(request.name().trim());
        entity.setIsTemplate(Boolean.TRUE.equals(request.isTemplate()));

        if (request.user() != null) {
            UserEntity owner = userRepository.findById(request.user())
                    .orElseThrow(() -> new ResourceNotFoundException("User not found"));
            entity.setUser(owner);
        }

        entity.setDescription(
                request.description() != null && !request.description().isBlank()
                        ? request.description().trim()
                        : null
        );
        syncBonuses(entity, request.bonuses());
        featRepository.flush();
        return featMapper.toResponse(entity);
    }

    @Override
    public FeatResponse findById(Long id) {
        return featMapper.toResponse(findEntityById(id));
    }

    @Override
    public Page<FeatResponse> findAll(String name, Pageable pageable) {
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
        Page<FeatEntity> page = (name == null || name.isBlank())
                ? featRepository.findAllByIsTemplateFalseAndUser_Id(currentUserId, limited)
                : featRepository.findAllByIsTemplateFalseAndUser_IdAndNameContainingIgnoreCase(
                currentUserId, name.trim(), limited
        );
        return page.map(featMapper::toResponse);
    }

    @Override
    public List<FeatResponse> findAllTemplates() {
        return featRepository.findByIsTemplateTrueOrderByNameAsc()
                .stream()
                .map(featMapper::toResponse)
                .toList();
    }

    @Override
    @Transactional
    public void deleteById(Long id) {
        FeatEntity entity = findEntityById(id);
        featRepository.delete(entity);
    }

    @Override
    @Transactional
    public void deleteAll() {
        featRepository.deleteAll();
    }
}