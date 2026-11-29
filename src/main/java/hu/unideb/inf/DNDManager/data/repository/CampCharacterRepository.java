package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.CampCharacterEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CampCharacterRepository extends JpaRepository<CampCharacterEntity, Long> {
}
