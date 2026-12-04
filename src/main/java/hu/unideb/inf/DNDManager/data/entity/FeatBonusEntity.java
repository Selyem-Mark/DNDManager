package hu.unideb.inf.DNDManager.data.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "feat_bonuses")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class FeatBonusEntity {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "feat_id", nullable = false)
    private FeatEntity feat;

    @Column(name = "target", length = 80, nullable = false)
    private String target;

    @Column(name = "bonus_value", nullable = false)
    private Integer value;

    @Column(name = "note", length = 255)
    private String note;
}