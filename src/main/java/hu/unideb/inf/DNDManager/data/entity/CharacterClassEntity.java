package hu.unideb.inf.DNDManager.data.entity;


import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Entity
@Table(name = "CharacterClass")
@Getter
@Setter
@AllArgsConstructor
@NoArgsConstructor
public class CharacterClassEntity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "characterId",nullable = false)
    private CharacterEntity characterId;
    @Column(name = "classname")
    private String classname;
    @Column(name = "level")
    private Integer level;
}
