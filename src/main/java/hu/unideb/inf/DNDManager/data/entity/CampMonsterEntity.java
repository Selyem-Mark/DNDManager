package hu.unideb.inf.DNDManager.data.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "CampMonster")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class CampMonsterEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "campId", nullable = false)
    private CampEntity campId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "monsterId", nullable = false)
    private MonsterEntity monsterId;

    @Column(name = "current_hp")
    private Integer currentHp;
}
