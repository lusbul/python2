import pygame

pygame.init()
screen = pygame.display.set_mode((480, 300))
pygame.display.set_caption("Злови рибку")
clock = pygame.time.Clock()
font = pygame.font.Font(None, 30)
cat = pygame.Rect(65, 156, 42, 32)
fish = pygame.Rect(365, 148, 16, 22)
score = 0
running = True

while running:
    for event in pygame.event.get():
        if event.type == pygame.QUIT:
            running = False
    keys = pygame.key.get_pressed()
    cat.x += 4 * (keys[pygame.K_RIGHT] - keys[pygame.K_LEFT])
    cat.y += 4 * (keys[pygame.K_DOWN] - keys[pygame.K_UP])
    cat.clamp_ip(pygame.Rect(0, 34, 480, 266))

    if cat.colliderect(fish):
        score += 1
        fish.x = 65 if fish.x > 240 else 365
        fish.y = 80 if fish.y > 120 else 180

    screen.fill("#d9f5db")
    x, y = cat.center
    for dx in (-13, 13):
        pygame.draw.polygon(screen, "white",
                            [(x + dx - 8, y - 7), (x + dx, y - 25), (x + dx + 8, y - 7)])
    pygame.draw.ellipse(screen, "white", cat)
    pygame.draw.ellipse(screen, "white", cat)
    for dx in (-7, 7):
        pygame.draw.circle(screen, "#223344", (x + dx, y - 3), 2)
    pygame.draw.circle(screen, "#e78494", (x, y + 3), 3)
    cx, cy = fish.center
    pygame.draw.ellipse(screen, "#246caa", fish)
    pygame.draw.polygon(screen, "#246caa", [(cx + 4, cy), (cx + 15, cy - 7), (cx + 15, cy + 7)])
    pygame.draw.circle(screen, "white", (cx - 4, cy - 2), 2)
    screen.blit(font.render(f"Fish: {score}", True, "#234234"), (12, 10))
    pygame.display.flip()
    clock.tick(60)

pygame.quit()
