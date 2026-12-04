package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.FeatEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

public interface FeatRepository extends JpaRepository<FeatEntity, Long> {
    boolean existsByNameIgnoreCase(String name);
    Page<FeatEntity> findAllByNameContainingIgnoreCase(String name, Pageable pageable);
}