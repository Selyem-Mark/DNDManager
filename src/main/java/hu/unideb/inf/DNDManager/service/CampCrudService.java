package hu.unideb.inf.DNDManager.service;

import hu.unideb.inf.DNDManager.service.dto.LocationCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.LocationResponse;
import hu.unideb.inf.DNDManager.service.dto.LocationUpdateRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;


public interface CampCrudService {

    void deleteById(Long id);
    void deleteAll();
}
