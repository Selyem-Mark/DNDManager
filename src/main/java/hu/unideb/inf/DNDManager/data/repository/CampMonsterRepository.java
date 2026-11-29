package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.CampMonsterEntity;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CampMonsterRepository extends JpaRepository<CampMonsterEntity, Long> {
    List<CampMonsterEntity> findByCampId_Id(Long campId);
    List<CampMonsterEntity> findByMonsterId_Id(Long monsterId);
}
