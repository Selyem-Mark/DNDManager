package hu.unideb.inf.DNDManager.service;

import hu.unideb.inf.DNDManager.service.dto.CharacterClassCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CharacterClassResponse;
import hu.unideb.inf.DNDManager.service.dto.CharacterClassUpdateRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;


public interface CharacterClassCrudService {
	CharacterClassResponse save(CharacterClassCreateRequest request);
    CharacterClassResponse update(Long id, CharacterClassUpdateRequest request);
    CharacterClassResponse findById(Long id);
    Page<CharacterClassResponse> findAll(String name, Pageable pageable);
    void deleteById(Long id);
    void deleteAll();
}
