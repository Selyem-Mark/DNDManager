package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.LocationEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface LocationRepository extends JpaRepository<LocationEntity, Long> {
    boolean existsByNameIgnoreCase(String name);

    List<LocationEntity> findByIsTemplateTrue();

    List<LocationEntity> findByIsTemplateTrueOrderByNameAsc();

    List<LocationEntity> findByUserId(Long user);

    Page<LocationEntity> findAllByIsTemplateFalseAndUser_Id(Long userId, Pageable pageable);

    Page<LocationEntity> findAllByIsTemplateFalseAndUser_IdAndNameContainingIgnoreCase(
            Long userId,
            String name,
            Pageable pageable
    );

    Page<LocationEntity> findAllByNameContainingIgnoreCase(String name, Pageable pageable);

    void deleteAllByIsTemplateFalse();
    @Modifying
    @Query(value = "UPDATE camp SET loc_Id = NULL WHERE loc_Id IN (SELECT id FROM location WHERE owner = :userId)", nativeQuery = true)
    void unlinkLocationFromCampsByOwnerId(@Param("userId") Long userId);

    @Modifying
    @Query(value = "DELETE FROM location WHERE owner = :userId", nativeQuery = true)
    void deleteLocationsByOwnerId(@Param("userId") Long userId);
}