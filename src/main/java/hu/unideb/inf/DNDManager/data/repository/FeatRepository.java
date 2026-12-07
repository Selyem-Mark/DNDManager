package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.FeatEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface FeatRepository extends JpaRepository<FeatEntity, Long> {
    boolean existsByNameIgnoreCase(String name);

    List<FeatEntity> findByIsTemplateTrueOrderByNameAsc();

    Page<FeatEntity> findAllByIsTemplateFalseAndUser_Id(Long userId, Pageable pageable);

    Page<FeatEntity> findAllByIsTemplateFalseAndUser_IdAndNameContainingIgnoreCase(
            Long userId,
            String name,
            Pageable pageable
    );
    @Modifying
    @Query(value = "DELETE FROM character_feats WHERE feat_id IN (SELECT id FROM feats WHERE owner = :userId)", nativeQuery = true)
    void deleteCharacterFeatsByFeatOwnerId(@Param("userId") Long userId);

    @Modifying
    @Query(value = "DELETE FROM feat_bonuses WHERE feat_id IN (SELECT id FROM feats WHERE owner = :userId)", nativeQuery = true)
    void deleteFeatBonusesByFeatOwnerId(@Param("userId") Long userId);

    @Modifying
    @Query(value = "DELETE FROM feats WHERE owner = :userId", nativeQuery = true)
    void deleteFeatsByOwnerId(@Param("userId") Long userId);
}