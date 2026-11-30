package hu.unideb.inf.DNDManager.controller;

import hu.unideb.inf.DNDManager.service.CharacterCrudService;
import hu.unideb.inf.DNDManager.service.dto.CharacterCreateRequest;
import hu.unideb.inf.DNDManager.service.dto.CharacterResponse;
import hu.unideb.inf.DNDManager.service.dto.CharacterUpdateRequest;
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
@RequestMapping("/api/characters")
@RequiredArgsConstructor
public class CharacterCrudController {
    private final CharacterCrudService characterService;

    @PostMapping
    public ResponseEntity<CharacterResponse> save(@Valid @RequestBody CharacterCreateRequest request) {
        CharacterResponse response = characterService.save(request);
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}").buildAndExpand(response.id()).toUri();
        return ResponseEntity.created(location).body(response);
    }

    @GetMapping
    public Page<CharacterResponse> findAll(
            @RequestParam(required = false) @Size(max = 100) String name,
            @PageableDefault(size = 20, sort = "id") Pageable pageable) {
        return characterService.findAll(name, pageable);
    }

    @GetMapping("/{id}")
    public CharacterResponse findById(@PathVariable @Positive Long id) {
        return characterService.findById(id);
    }

    @PutMapping("/{id}")
    public CharacterResponse update(@PathVariable @Positive Long id,
                                    @Valid @RequestBody CharacterUpdateRequest request) {
        return characterService.update(id, request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteById(@PathVariable @Positive Long id) {
        characterService.deleteById(id);
    }

    @DeleteMapping
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteAll() {
        characterService.deleteAll();
    }
}
