package hu.unideb.inf.DNDManager.service;

import hu.unideb.inf.DNDManager.service.dto.CampCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CampResponse;
import hu.unideb.inf.DNDManager.service.dto.CampUpdateRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;


public interface CampCrudService {
	CampResponse save(CampCreateRequest request);
    CampResponse update(Long id, CampUpdateRequest request);
    CampResponse findById(Long id);
    Page<CampResponse> findAll(String name, Pageable pageable);
    void deleteById(Long id);
    void deleteAll();
}
