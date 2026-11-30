package hu.unideb.inf.DNDManager.controller;

import hu.unideb.inf.DNDManager.service.CampCharacterCrudService;
import hu.unideb.inf.DNDManager.service.dto.CampCharacterCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CampCharacterResponse;
import hu.unideb.inf.DNDManager.service.dto.CampCharacterUpdateRequest;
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

@RestController
@RequestMapping("/api/camp-characters")
@RequiredArgsConstructor
public class CampCharacterCrudController {
    private final CampCharacterCrudService campCharacterService;

    @PostMapping
    public ResponseEntity<CampCharacterResponse> save(@Valid @RequestBody CampCharacterCreateRequest request) {
        CampCharacterResponse response = campCharacterService.save(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(response.id()).toUri();
        return ResponseEntity.created(location).body(response);
    }

    @GetMapping
    public Page<CampCharacterResponse> findAll(
            @RequestParam(required = false) @Size(max = 100) String name,
            @PageableDefault(size = 20, sort = "id") Pageable pageable) {
        return campCharacterService.findAll(name, pageable);
    }

    @GetMapping("/{id}")
    public CampCharacterResponse findById(@PathVariable @Positive Long id) {
        return campCharacterService.findById(id);
    }

    @PutMapping("/{id}")
    public CampCharacterResponse update(@PathVariable @Positive Long id,
                                        @Valid @RequestBody CampCharacterUpdateRequest request) {
        return campCharacterService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteById(@PathVariable @Positive Long id) {
        campCharacterService.deleteById(id);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAll() {
        campCharacterService.deleteAll();
    }
}
