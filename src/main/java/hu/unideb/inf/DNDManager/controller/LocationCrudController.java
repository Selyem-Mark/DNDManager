package hu.unideb.inf.DNDManager.controller;

import hu.unideb.inf.DNDManager.service.LocationCrudService;
import hu.unideb.inf.DNDManager.service.dto.LocationCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.LocationResponse;
import hu.unideb.inf.DNDManager.service.dto.LocationUpdateRequest;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import java.net.URI;
import java.util.List;

@RestController
@RequestMapping("/api/locations")
@RequiredArgsConstructor
public class LocationCrudController {
    private final LocationCrudService locationService;

    @PostMapping
    public ResponseEntity<LocationResponse> save(@Valid @RequestBody LocationCreateRequest request) {
        LocationResponse response = locationService.save(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(response.id()).toUri();
        return ResponseEntity.created(location).body(response);
    }

    @PutMapping("/{id}")
    public LocationResponse update(@PathVariable @Positive Long id,
                                   @Valid @RequestBody LocationUpdateRequest request) {
        return locationService.update(id, request);
    }

    @GetMapping("/templates")
    public ResponseEntity<List<LocationResponse>> getTemplates() {
        return ResponseEntity.ok(locationService.findAllTemplates());
    }

    @GetMapping("/{id}")
    public LocationResponse findById(@PathVariable @Positive Long id) {
        return locationService.findById(id);
    }

    @GetMapping
    public Page<LocationResponse> findAll(
            @RequestParam(required = false) @Size(max = 100) String name,
            @PageableDefault(size = 20, sort = "id") Pageable pageable) {
        return locationService.findAll(name, pageable);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteById(@PathVariable @Positive Long id) {
        locationService.deleteById(id);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAll() {
        locationService.deleteAll();
    }
}