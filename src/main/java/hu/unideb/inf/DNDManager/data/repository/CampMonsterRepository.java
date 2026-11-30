package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.CampMonsterEntity;
import hu.unideb.inf.DNDManager.data.entity.LocationEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface CampMonsterRepository extends JpaRepository<CampMonsterEntity, Long> {
    List<CampMonsterEntity> findByCampId_Id(Long campId);
    List<CampMonsterEntity> findByMonsterId_Id(Long monsterId);
    Page<CampMonsterEntity> findAllByNameContainingIgnoreCase(String name, Pageable pageable);
}
