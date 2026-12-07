package hu.unideb.inf.DNDManager.data.repository;

import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepository extends JpaRepository<UserEntity, Long> {
    Optional<UserEntity> findByUsername(String username);
    Optional<UserEntity> findByEmail(String email);
    Page<UserEntity> findAllByUsernameContainingIgnoreCase(String username, Pageable pageable);
    boolean existsByUsername(String username);
    boolean existsByUsernameAndIdNot(String username,Long id);
    boolean existsByEmail(String email);
    boolean existsByEmailAndIdNot(String email,Long id);
    @Modifying
    @Query(value = "DELETE FROM camp WHERE dm = :userId", nativeQuery = true)
    void deleteCampaignsByUserId(@Param("userId") Long userId);
    @Modifying
    @Query(value = "DELETE FROM monster WHERE owner = :userId", nativeQuery = true)
    void deleteMonstersByUserId(@Param("userId") Long userId);
    @Modifying
    @Query(value = "DELETE FROM spells WHERE owner = :userId", nativeQuery = true)
    void deleteSpellsByUserId(@Param("userId") Long userId);
    @Modifying
    @Query(value = "DELETE FROM location WHERE owner = :userId", nativeQuery = true)
    void deleteLocationByUserId(@Param("userId") Long userId);
    @Modifying
    @Query(value = "DELETE FROM feats WHERE owner = :userId", nativeQuery = true)
    void deleteFeatByUserId(@Param("userId") Long userId);
    @Modifying
    @Query(value = "DELETE FROM characters WHERE player = :userId", nativeQuery = true)
    void deleteCharacterByUserId(@Param("userId") Long userId);
}
