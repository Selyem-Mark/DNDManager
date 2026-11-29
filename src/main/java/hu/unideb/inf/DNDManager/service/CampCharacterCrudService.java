package hu.unideb.inf.DNDManager.service;

import hu.unideb.inf.DNDManager.service.dto.CampCharacterCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CampCharacterResponse;
import hu.unideb.inf.DNDManager.service.dto.CampCharacterUpdateRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;


public interface CampCharacterCrudService {
    CampCharacterResponse save(CampCharacterCreateRequest request);
    CampCharacterResponse update(Long id, CampCharacterUpdateRequest request);
    CampCharacterResponse findById(Long id);
    Page<CampCharacterResponse> findAll(String name, Pageable pageable);
    void deleteById(Long id);
    void deleteAll();
}
