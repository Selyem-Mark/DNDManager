package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.CampEntity;
import hu.unideb.inf.DNDManager.data.entity.LocationEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface CampRepository extends JpaRepository<CampEntity, Long> {
    Optional<CampEntity> findByName(String name);
    boolean existsByName(String name);
    List<CampEntity> findByDm_Id(Long dmId);
    Page<CampEntity> findAllByNameContainingIgnoreCase(String name, Pageable pageable);
}
