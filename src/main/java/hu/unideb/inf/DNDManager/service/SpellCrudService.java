package hu.unideb.inf.DNDManager.service;

import hu.unideb.inf.DNDManager.service.dto.SpellCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.SpellResponse;
import hu.unideb.inf.DNDManager.service.dto.SpellUpdateRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface SpellCrudService {
    SpellResponse save(SpellCreateRequest request);
    SpellResponse update(Long id, SpellUpdateRequest request);
    SpellResponse findById(Long id);
    Page<SpellResponse> findAll(String name, Integer spellLevel, Pageable pageable);
    List<SpellResponse> findAllTemplates();
    void deleteById(Long id);
    void deleteAll();
}