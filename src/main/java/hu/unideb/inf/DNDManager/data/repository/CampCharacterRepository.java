package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.CampCharacterEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CampCharacterRepository extends JpaRepository<CampCharacterEntity, Long> {
    List<CampCharacterEntity> findByCampId_Id(Long campId);
    List<CampCharacterEntity> findByCharacterId_Id(Long characterId);
}
