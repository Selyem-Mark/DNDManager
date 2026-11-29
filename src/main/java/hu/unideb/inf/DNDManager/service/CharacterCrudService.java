package hu.unideb.inf.DNDManager.service;

import hu.unideb.inf.DNDManager.service.dto.CharacterCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CharacterResponse;
import hu.unideb.inf.DNDManager.service.dto.CharacterUpdateRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;


public interface CharacterCrudService {
	CharacterResponse save(CharacterCreateRequest request);
    CharacterResponse update(Long id, CharacterUpdateRequest request);
    CharacterResponse findById(Long id);
    Page<CharacterResponse> findAll(String name, Pageable pageable);
    void deleteById(Long id);
    void deleteAll();
}
