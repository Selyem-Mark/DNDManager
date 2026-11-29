package hu.unideb.inf.DNDManager.service;

import hu.unideb.inf.DNDManager.service.dto.MonsterCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.MonsterResponse;
import hu.unideb.inf.DNDManager.service.dto.MonsterUpdateRequest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;


public interface MonsterCrudService {
	MonsterResponse save(MonsterCreateRequest request);
    MonsterResponse update(Long id, MonsterUpdateRequest request);
    MonsterResponse findById(Long id);
    Page<MonsterResponse> findAll(String name, Pageable pageable);
    void deleteById(Long id);
    void deleteAll();
}
