package hu.unideb.inf.DNDManager.service;

import hu.unideb.inf.DNDManager.service.dto.FeatCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.FeatResponse;
import hu.unideb.inf.DNDManager.service.dto.FeatUpdateRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

public interface FeatCrudService {
    FeatResponse save(FeatCreateRequest request);
    FeatResponse update(Long id, FeatUpdateRequest request);
    FeatResponse findById(Long id);
    Page<FeatResponse> findAll(String name, Pageable pageable);
    void deleteById(Long id);
    void deleteAll();
}