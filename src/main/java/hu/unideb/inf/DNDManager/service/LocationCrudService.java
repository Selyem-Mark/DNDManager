package hu.unideb.inf.DNDManager.service;

import hu.unideb.inf.DNDManager.service.dto.LocationCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.LocationResponse;
import hu.unideb.inf.DNDManager.service.dto.LocationUpdateRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface LocationCrudService {
    LocationResponse save(LocationCreateRequest request);
    LocationResponse update(Long id, LocationUpdateRequest request);
    LocationResponse findById(Long id);
    Page<LocationResponse> findAll(String name, Pageable pageable);
    List<LocationResponse> findAllTemplates();
    void deleteById(Long id);
    void deleteAll();
}