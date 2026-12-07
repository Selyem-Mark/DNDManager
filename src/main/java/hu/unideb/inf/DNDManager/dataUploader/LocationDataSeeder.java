package hu.unideb.inf.DNDManager.dataUploader;

import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import hu.unideb.inf.DNDManager.data.entity.UserEntity;
import hu.unideb.inf.DNDManager.data.repository.LocationRepository;
import hu.unideb.inf.DNDManager.data.repository.UserRepository;
import hu.unideb.inf.DNDManager.service.LocationCrudService;
import hu.unideb.inf.DNDManager.service.dto.LocationCreateRequest;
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
public class LocationDataSeeder {

    private static final Long SEED_USER_ID = 1L;
    private static final Path SEED_FILE_PATH = Path.of(
            "src/main/java/hu/unideb/inf/DNDManager/dataUploader/locations-seed.json"
    );
    private static final Logger log = LoggerFactory.getLogger(LocationDataSeeder.class);

    private final LocationCrudService locationCrudService;
    private final LocationRepository locationRepository;
    private final UserRepository userRepository;

    @Bean
    public CommandLineRunner seedTemplateLocations() {
        return args -> {
            Path absPath = SEED_FILE_PATH.toAbsolutePath();
            log.info("LocationDataSeeder elindult, fájl keresése: {}", absPath);

            if (!Files.exists(SEED_FILE_PATH)) {
                log.warn("Nem található a seed fájl: {}", absPath);
                return;
            }

            UserEntity owner = userRepository.findById(SEED_USER_ID)
                    .orElseThrow(() -> new IllegalStateException("Nem található 1-es ID-jú UserEntity"));

            ObjectMapper objectMapper = new ObjectMapper();

            try (InputStream is = Files.newInputStream(SEED_FILE_PATH)) {
                List<LocationSeedItem> items = objectMapper.readValue(is, new TypeReference<>() {});
                log.info("Beolvasott helyszínek száma a JSON-ból: {}", items.size());

                int savedCount = 0;
                for (LocationSeedItem item : items) {
                    if (item == null || item.name() == null || item.name().isBlank()) {
                        continue;
                    }

                    String trimmedName = trimToMax(item.name(), 255);
                    if (trimmedName == null || existsByExactNameIgnoreCase(trimmedName)) {
                        continue;
                    }

                    LocationCreateRequest request = new LocationCreateRequest(
                            true,
                            trimmedName,
                            trimToMax(item.type(), 120),
                            trimToMax(item.desc(), 2000),
                            trimToMax(item.dmNote(), 2000),
                            owner.getId()
                    );

                    locationCrudService.save(request);
                    savedCount++;
                }

                log.info("Sikeresen elmentett sablon helyszínek száma: {}", savedCount);
            } catch (Exception e) {
                log.error("Hiba történt a locations-seed.json feldolgozása közben", e);
            }
        };
    }

    private boolean existsByExactNameIgnoreCase(String name) {
        return locationRepository
                .findAllByNameContainingIgnoreCase(name, PageRequest.of(0, 50))
                .getContent()
                .stream()
                .anyMatch(loc -> loc.getName() != null && loc.getName().equalsIgnoreCase(name));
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

    public record LocationSeedItem(
            Boolean isTemplate,
            String name,
            String type,
            String desc,
            String dmNote,
            Long user
    ) {}
}