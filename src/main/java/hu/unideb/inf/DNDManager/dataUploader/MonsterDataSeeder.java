
package hu.unideb.inf.DNDManager.dataUploader;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import hu.unideb.inf.DNDManager.data.repository.MonsterRepository;
import hu.unideb.inf.DNDManager.data.repository.UserRepository;
import hu.unideb.inf.DNDManager.service.MonsterCrudService;
import hu.unideb.inf.DNDManager.service.dto.MonsterCreateRequest;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.data.domain.PageRequest;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

@Configuration
@RequiredArgsConstructor
public class MonsterDataSeeder {

    private static final Long SEED_USER_ID = 1L;
    private static final Path SEED_FILE_PATH = Path.of(
            "src/main/java/hu/unideb/inf/DNDManager/dataUploader/monsters-seed.json"
    );
    private static final Logger log = LoggerFactory.getLogger(MonsterDataSeeder.class);

    private final MonsterCrudService monsterCrudService;
    private final MonsterRepository monsterRepository;
    private final UserRepository userRepository;

    @Bean
    public CommandLineRunner seedTemplateMonsters() {
        return args -> {
            Path absPath = SEED_FILE_PATH.toAbsolutePath();
            log.info("MonsterDataSeeder elindult, fájl keresése: {}", absPath);

            if (!Files.exists(SEED_FILE_PATH)) {
                log.warn("Nem található a seed fájl: {}", absPath);
                return;
            }

            UserEntity owner = userRepository.findById(SEED_USER_ID)
                    .orElseThrow(() -> new IllegalStateException("Nem található 1-es ID-jú UserEntity"));

            ObjectMapper objectMapper = new ObjectMapper();

            try (InputStream is = Files.newInputStream(SEED_FILE_PATH)) {
                List<MonsterSeedItem> items = objectMapper.readValue(is, new TypeReference<>() {});
                log.info("Beolvasott szörnyek száma a JSON-ból: {}", items.size());

                int savedCount = 0;
                for (MonsterSeedItem item : items) {
                    if (item == null || item.name() == null || item.name().isBlank()) {
                        continue;
                    }

                    String trimmedName = trimToMax(item.name(), 100);
                    if (trimmedName == null || existsByExactNameIgnoreCase(trimmedName)) {
                        continue;
                    }

                    int ac = item.ac() != null ? Math.max(1, item.ac()) : 10;
                    int hp = item.maxHp() != null ? Math.max(1, item.maxHp()) : 10;
                    int dl = item.dl() != null ? Math.max(1, item.dl()) : 1;

                    // Igazítsd a MonsterCreateRequest konstruktor paramétereihez:
                    MonsterCreateRequest request = new MonsterCreateRequest(
                            true,
                            trimToMax(item.name(), 100),
                            trimToMax(item.type(), 120),
                            hp,
                            ac,
                            trimToMax(item.desc(), 2000),
                            null,
                            dl,
                            owner.getId()
                    );

                    monsterCrudService.save(request);
                    savedCount++;
                }

                log.info("Sikeresen elmentett sablon szörnyek száma: {}", savedCount);
            } catch (Exception e) {
                log.error("Hiba történt a monsters-seed.json feldolgozása közben", e);
            }
        };
    }

    private boolean existsByExactNameIgnoreCase(String name) {
        return monsterRepository
                .findAllByNameContainingIgnoreCase(name, PageRequest.of(0, 50))
                .getContent()
                .stream()
                .anyMatch(m -> m.getName() != null && m.getName().equalsIgnoreCase(name));
    }

    private int clampStat(Integer value, int fallback) {
        if (value == null) {
            return fallback;
        }
        return Math.min(30, Math.max(1, value));
    }

    private String trimToNull(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }

    private String trimToMax(String value, int maxLength) {
        String trimmed = trimToNull(value);
        if (trimmed == null || trimmed.length() <= maxLength) {
            return trimmed;
        }
        return trimmed.substring(0, maxLength);
    }

    public record MonsterSeedItem(
            Boolean isTemplate,
            String name,
            String type,
            Integer maxHp,
            Integer ac,
            String desc,
            String dmNote,
            Integer dl,
            Long user
    ) {}
}