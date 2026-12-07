package hu.unideb.inf.DNDManager.service.impl;

import hu.unideb.inf.DNDManager.data.entity.SpellEntity;
import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import hu.unideb.inf.DNDManager.data.repository.SpellRepository;
import hu.unideb.inf.DNDManager.data.repository.UserRepository;
import hu.unideb.inf.DNDManager.service.SpellCrudService;
import hu.unideb.inf.DNDManager.service.dto.SpellCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.SpellResponse;
import hu.unideb.inf.DNDManager.service.dto.SpellUpdateRequest;
import hu.unideb.inf.DNDManager.service.exeption.BadRequestException;
import hu.unideb.inf.DNDManager.service.exeption.ResourceNotFoundException;
import hu.unideb.inf.DNDManager.service.mapper.SpellMapper;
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
public class SpellCrudServiceImpl implements SpellCrudService {
    private static final Set<String> CAN_BE_SORTED = Set.of("id", "name", "spellLevel", "school");

    private final SpellRepository spellRepository;
    private final SpellMapper spellMapper;
    private final UserRepository userRepository;

    private SpellEntity findEntityById(Long id) {
        return spellRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Spell not found"));
    }

    private String cleanOptional(String value) {
        return value != null && !value.isBlank() ? value.trim() : null;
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

    @Override
    @Transactional
    public SpellResponse save(SpellCreateRequest request) {
        SpellEntity entity = spellMapper.toEntity(request);
        entity.setName(request.name().trim());
        entity.setSpellLevel(request.spellLevel() != null ? request.spellLevel() : 0);
        entity.setSchool(cleanOptional(request.school()));
        entity.setCastingTime(cleanOptional(request.castingTime()));
        entity.setRange(cleanOptional(request.range()));
        entity.setDuration(cleanOptional(request.duration()));
        entity.setClasses(cleanOptional(request.classes()));
        entity.setDescription(cleanOptional(request.description()));
        entity.setEffect(cleanOptional(request.effect()));
        entity.setAttacSave(cleanOptional(request.attacSave()));
        entity.setIsTemplate(Boolean.TRUE.equals(request.isTemplate()));

        Long targetUserId = request.user() != null ? request.user() : resolveCurrentUserId();
        UserEntity owner = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        entity.setUser(owner);

        return spellMapper.toResponse(spellRepository.save(entity));
    }

    @Override
    @Transactional
    public SpellResponse update(Long id, SpellUpdateRequest request) {
        SpellEntity entity = findEntityById(id);
        spellMapper.updateEntity(request, entity);
        entity.setName(request.name().trim());
        if (request.spellLevel() != null) {
            entity.setSpellLevel(request.spellLevel());
        }
        entity.setSchool(cleanOptional(request.school()));
        entity.setCastingTime(cleanOptional(request.castingTime()));
        entity.setRange(cleanOptional(request.range()));
        entity.setDuration(cleanOptional(request.duration()));
        entity.setClasses(cleanOptional(request.classes()));
        entity.setDescription(cleanOptional(request.description()));
        entity.setEffect(cleanOptional(request.effect()));
        entity.setAttacSave(cleanOptional(request.attacSave()));
        entity.setIsTemplate(Boolean.TRUE.equals(request.isTemplate()));

        if (request.user() != null) {
            UserEntity owner = userRepository.findById(request.user())
                    .orElseThrow(() -> new ResourceNotFoundException("User not found"));
            entity.setUser(owner);
        }

        spellRepository.flush();
        return spellMapper.toResponse(entity);
    }

    @Override
    public SpellResponse findById(Long id) {
        return spellMapper.toResponse(findEntityById(id));
    }

    @Override
    public Page<SpellResponse> findAll(String name, Integer spellLevel, Pageable pageable) {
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
        boolean hasName = name != null && !name.isBlank();
        boolean hasLevel = spellLevel != null;

        Page<SpellEntity> page;
        if (hasName && hasLevel) {
            page = spellRepository.findAllByIsTemplateFalseAndUser_IdAndNameContainingIgnoreCaseAndSpellLevel(
                    currentUserId, name.trim(), spellLevel, limited
            );
        } else if (hasName) {
            page = spellRepository.findAllByIsTemplateFalseAndUser_IdAndNameContainingIgnoreCase(
                    currentUserId, name.trim(), limited
            );
        } else if (hasLevel) {
            page = spellRepository.findAllByIsTemplateFalseAndUser_IdAndSpellLevel(
                    currentUserId, spellLevel, limited
            );
        } else {
            page = spellRepository.findAllByIsTemplateFalseAndUser_Id(currentUserId, limited);
        }

        return page.map(spellMapper::toResponse);
    }

    @Override
    public List<SpellResponse> findAllTemplates() {
        return spellRepository.findByIsTemplateTrueOrderByNameAsc()
                .stream()
                .map(spellMapper::toResponse)
                .toList();
    }
    @Override
    @Transactional
    public void deleteById(Long id) {
        SpellEntity entity = findEntityById(id);
        spellRepository.delete(entity);
    }

    @Override
    @Transactional
    public void deleteAll() {
        spellRepository.deleteAll();
    }
}