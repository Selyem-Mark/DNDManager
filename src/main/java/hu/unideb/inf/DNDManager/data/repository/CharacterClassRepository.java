package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.CharacterClassEntity;
import hu.unideb.inf.DNDManager.data.entity.MonsterEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CharacterClassRepository extends JpaRepository<CharacterClassEntity, Long> {
    List<CharacterClassEntity> findByCharacterId_Id(Long characterId);
    Page<CharacterClassEntity> findAllByClassnameContainingIgnoreCase(String name, Pageable pageable);
}
