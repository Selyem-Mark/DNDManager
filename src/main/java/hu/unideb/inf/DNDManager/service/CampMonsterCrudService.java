package hu.unideb.inf.DNDManager.service;

import hu.unideb.inf.DNDManager.service.dto.CampMonsterCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CampMonsterResponse;
import hu.unideb.inf.DNDManager.service.dto.CampMonsterUpdateRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;


public interface CampMonsterCrudService {
	CampMonsterResponse save(CampMonsterCreateRequest request);
    CampMonsterResponse update(Long id, CampMonsterUpdateRequest request);
    CampMonsterResponse findById(Long id);
    Page<CampMonsterResponse> findAll(String name, Pageable pageable);
    void deleteById(Long id);
    void deleteAll();
}
