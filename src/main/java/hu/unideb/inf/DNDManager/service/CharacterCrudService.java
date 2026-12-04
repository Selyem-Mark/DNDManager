package hu.unideb.inf.DNDManager.service;

import hu.unideb.inf.DNDManager.data.entity.CharacterEntity;
import hu.unideb.inf.DNDManager.data.entity.SpellSlotEntity;
import hu.unideb.inf.DNDManager.service.dto.CharacterCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CharacterResponse;
import hu.unideb.inf.DNDManager.service.dto.CharacterUpdateRequest;
import hu.unideb.inf.DNDManager.service.dto.SpellSlotResponse;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.util.List;


public interface CharacterCrudService {
	CharacterResponse save(CharacterCreateRequest request);
    CharacterResponse update(Long id, CharacterUpdateRequest request);
    CharacterResponse findById(Long id);
    Page<CharacterResponse> findAll(String name, Pageable pageable);
    void deleteById(Long id);
    void deleteAll();

}
