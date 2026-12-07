package hu.unideb.inf.DNDManager.data.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "feats")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class FeatEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "name", length = 120, nullable = false)
    private String name;

    @Column(name = "min_level")
    private Integer minLevel;

    @Column(name = "description", length = 2000)
    private String description;

    @Column(name = "isTemplate", nullable = false)
    private Boolean isTemplate =false;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "owner",nullable = false)
    private UserEntity user;

    @OneToMany(mappedBy = "feat", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<FeatBonusEntity> bonuses = new ArrayList<>();

    public void addBonus(FeatBonusEntity bonus) {
        bonuses.add(bonus);
        bonus.setFeat(this);
    }

    public void removeBonus(FeatBonusEntity bonus) {
        bonuses.remove(bonus);
        bonus.setFeat(null);
    }
}