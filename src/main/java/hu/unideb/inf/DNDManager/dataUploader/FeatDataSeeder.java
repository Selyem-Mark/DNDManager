package hu.unideb.inf.DNDManager.dataUploader;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import hu.unideb.inf.DNDManager.data.repository.FeatRepository;
import hu.unideb.inf.DNDManager.data.repository.UserRepository;
import hu.unideb.inf.DNDManager.service.FeatCrudService;
import hu.unideb.inf.DNDManager.service.dto.FeatBonusResponse;
import hu.unideb.inf.DNDManager.service.dto.FeatCreateRequest;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Collections;
import java.util.List;

@Configuration
@RequiredArgsConstructor
public class FeatDataSeeder {

    private static final Long SEED_USER_ID = 1L;
    private static final Path SEED_FILE_PATH = Path.of(
            "src/main/java/hu/unideb/inf/DNDManager/dataUploader/feats-seed.json"
    );
    private static final Logger log = LoggerFactory.getLogger(FeatDataSeeder.class);

    private final FeatCrudService featCrudService;
    private final FeatRepository featRepository;
    private final UserRepository userRepository;

    @Bean
    public CommandLineRunner seedTemplateFeats() {
        return args -> {
            Path absPath = SEED_FILE_PATH.toAbsolutePath();
            log.info("FeatDataSeeder elindult, fájl keresése: {}", absPath);

            if (!Files.exists(SEED_FILE_PATH)) {
                log.warn("Nem található a seed fájl: {}", absPath);
                return;
            }

            UserEntity owner = userRepository.findById(SEED_USER_ID)
                    .orElseThrow(() -> new IllegalStateException("Nem található 1-es ID-jú UserEntity"));

            ObjectMapper objectMapper = new ObjectMapper();

            try (InputStream is = Files.newInputStream(SEED_FILE_PATH)) {
                List<FeatSeedItem> items = objectMapper.readValue(is, new TypeReference<>() {});
                log.info("Beolvasott feat-ek száma a JSON-ból: {}", items.size());

                int savedCount = 0;
                for (FeatSeedItem item : items) {
                    if (item == null || item.name() == null || item.name().isBlank()) {
                        continue;
                    }

                    String trimmedName = trimToMax(item.name(), 120);
                    if (trimmedName == null || featRepository.existsByNameIgnoreCase(trimmedName)) {
                        continue;
                    }

                    Integer minLevel = (item.minLevel() != null && item.minLevel() >= 1)
                            ? item.minLevel()
                            : null;

                    List<FeatBonusResponse> mappedBonuses = item.bonuses() == null
                            ? Collections.emptyList()
                            : item.bonuses().stream()
                            .filter(b -> b != null && b.target() != null && !b.target().isBlank() && b.value() != null)
                            .map(b -> new FeatBonusResponse(
                                    b.target().trim().toUpperCase(),
                                    b.value(),
                                    trimToNull(b.note())
                            ))
                            .toList();

                    FeatCreateRequest request = new FeatCreateRequest(
                            trimmedName,
                            minLevel,
                            trimToMax(item.description(), 2000),
                            mappedBonuses,
                            true,
                            owner.getId()
                    );

                    featCrudService.save(request);
                    savedCount++;
                }

                log.info("Sikeresen elmentett sablon feat-ek száma: {}", savedCount);
            } catch (Exception e) {
                log.error("Hiba történt a feats-seed.json feldolgozása közben", e);
            }
        };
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

    public record FeatBonusSeedItem(
            String target,
            Integer value,
            String note
    ) {}

    public record FeatSeedItem(
            String name,
            Boolean isTemplate,
            Long user,
            Integer minLevel,
            String description,
            List<FeatBonusSeedItem> bonuses
    ) {}
}