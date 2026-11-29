package hu.unideb.inf.DNDManager.data.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDate;

@Entity
@Table(name = "CampCharacter")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class CampCharacterEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "CampId", nullable = false)
    private CampEntity campId;
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "CharacterId", nullable = false)
    private CharacterEntity characterId;
    @Column(name = "status")
    private String status;
    @Column(name = "joined")
    private LocalDate jouned;


}
