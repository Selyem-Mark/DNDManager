package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.CampEntity;
import org.springframework.data.jpa.repository.JpaRepository;

public interface CampRepository extends JpaRepository<CampEntity, Long> {
}
