package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.CharacterEntity;
import hu.unideb.inf.DNDManager.data.entity.LocationEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface CharacterRepository extends JpaRepository<CharacterEntity, Long> {
    List<CharacterEntity> findByUserId(Long user);
    boolean existsByName(String name);
    Page<CharacterEntity> findAllByNameContainingIgnoreCase(String name, Pageable pageable);
    @Modifying
    @Query(value = "DELETE FROM camp_character WHERE \"CHARACTER\" IN (SELECT id FROM Characters WHERE player = :userId)", nativeQuery = true)
    void deleteCampCharactersByPlayerId(@Param("userId") Long userId);

    @Modifying
    @Query(value = "DELETE FROM character_class WHERE \"CHARACTER\" IN (SELECT id FROM Characters WHERE player = :userId)", nativeQuery = true)
    void deleteCharacterClassesByPlayerId(@Param("userId") Long userId);

    @Modifying
    @Query(value = "DELETE FROM spell_slot WHERE character_id IN (SELECT id FROM Characters WHERE player = :userId)", nativeQuery = true)
    void deleteSpellSlotsByPlayerId(@Param("userId") Long userId);

    @Modifying
    @Query(value = "DELETE FROM character_feats WHERE character_id IN (SELECT id FROM Characters WHERE player = :userId)", nativeQuery = true)
    void deleteCharacterFeatsByPlayerId(@Param("userId") Long userId);

    @Modifying
    @Query(value = "DELETE FROM character_spells WHERE character_id IN (SELECT id FROM Characters WHERE player = :userId)", nativeQuery = true)
    void deleteCharacterSpellsByPlayerId(@Param("userId") Long userId);

    @Modifying
    @Query(value = "DELETE FROM Characters WHERE player = :userId", nativeQuery = true)
    void deleteCharactersByPlayerId(@Param("userId") Long userId);
}
