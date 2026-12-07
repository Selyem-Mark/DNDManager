package hu.unideb.inf.DNDManager.dataUploader;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import hu.unideb.inf.DNDManager.data.repository.SpellRepository;
import hu.unideb.inf.DNDManager.data.repository.UserRepository;
import hu.unideb.inf.DNDManager.service.SpellCrudService;
import hu.unideb.inf.DNDManager.service.dto.SpellCreateRequest;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

@Configuration
@RequiredArgsConstructor
public class SpellDataSeeder {

    private static final Long SEED_USER_ID = 1L;
    private static final Path SEED_FILE_PATH = Path.of(
            "src/main/java/hu/unideb/inf/DNDManager/dataUploader/spells-seed.json"
    );
    private static final Logger log = LoggerFactory.getLogger(SpellDataSeeder.class);

    private final SpellCrudService spellCrudService;
    private final SpellRepository spellRepository;
    private final UserRepository userRepository;

    @Bean
    public CommandLineRunner seedTemplateSpells() {
        return args -> {
            Path absPath = SEED_FILE_PATH.toAbsolutePath();
            log.info("SpellDataSeeder elindult, fájl keresése: {}", absPath);

            if (!Files.exists(SEED_FILE_PATH)) {
                log.warn("Nem található a seed fájl: {}", absPath);
                return;
            }

            UserEntity owner = userRepository.findById(SEED_USER_ID)
                    .orElseThrow(() -> new IllegalStateException("Nem található 1-es ID-jú UserEntity"));

            ObjectMapper objectMapper = new ObjectMapper();

            try (InputStream is = Files.newInputStream(SEED_FILE_PATH)) {
                List<SpellSeedItem> items = objectMapper.readValue(is, new TypeReference<>() {});
                log.info("Beolvasott varázslatok száma a JSON-ból: {}", items.size());

                int savedCount = 0;
                for (SpellSeedItem item : items) {
                    if (item.name() == null || item.name().isBlank()) {
                        continue;
                    }

                    String trimmedName = item.name().trim();
                    if (spellRepository.existsByNameIgnoreCase(trimmedName)) {
                        continue;
                    }

                    int level = item.spellLevel() != null ? item.spellLevel() : 0;
                    if (level < 0 || level > 9) {
                        level = 0;
                    }

                    SpellCreateRequest request = new SpellCreateRequest(
                            trimmedName,
                            level,
                            trimToMax(item.school(), 60),
                            trimToMax(item.castingTime(), 80),
                            trimToMax(item.range(), 80),
                            trimToMax(item.duration(), 80),
                            trimToMax(item.classes(), 255),
                            trimToMax(item.description(), 4000),
                            true,
                            owner.getId(),
                            trimToNull(item.effect()),
                            trimToNull(item.attacSave())
                    );

                    spellCrudService.save(request);
                    savedCount++;
                }

                log.info("Sikeresen elmentett sablon varázslatok száma: {}", savedCount);
            } catch (Exception e) {
                log.error("Hiba történt a spells-seed.json feldolgozása közben", e);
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

    public record SpellSeedItem(
            String name,
            Boolean isTemplate,
            Long user,
            Integer spellLevel,
            String school,
            String castingTime,
            String range,
            String duration,
            String attacSave,
            String effect,
            String classes,
            String description
    ) {}
}