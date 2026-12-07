package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.CampEntity;
import hu.unideb.inf.DNDManager.data.entity.LocationEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface CampRepository extends JpaRepository<CampEntity, Long> {
    Optional<CampEntity> findByName(String name);
    boolean existsByName(String name);
    List<CampEntity> findByDm_Id(Long dm);
    Page<CampEntity> findAllByNameContainingIgnoreCase(String name, Pageable pageable);
    @Modifying
    @Query(value = "DELETE FROM camp_character WHERE camp IN (SELECT id FROM camp WHERE dm = :userId)", nativeQuery = true)
    void deleteCampCharactersByDmId(@Param("userId") Long userId);

    @Modifying
    @Query(value = "DELETE FROM camp_monster WHERE camp IN (SELECT id FROM camp WHERE dm = :userId)", nativeQuery = true)
    void deleteCampMonstersByDmId(@Param("userId") Long userId);

    @Modifying
    @Query(value = "DELETE FROM camp WHERE dm = :userId", nativeQuery = true)
    void deleteCampsByDmId(@Param("userId") Long userId);
}
