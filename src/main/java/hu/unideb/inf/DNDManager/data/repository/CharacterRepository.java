package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.CharacterEntity;
import hu.unideb.inf.DNDManager.data.entity.LocationEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CharacterRepository extends JpaRepository<CharacterEntity, Long> {
    List<CharacterEntity> findByUserId_Id(Long userId);
    boolean existsByName(String name);
    Page<CharacterEntity> findAllByNameContainingIgnoreCase(String name, Pageable pageable);
}
