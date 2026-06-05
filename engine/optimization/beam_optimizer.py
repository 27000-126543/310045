import numpy as np
import sys
import json
from pathlib import Path
import time

sys.path.insert(0, str(Path(__file__).parent.parent))
from utils.helpers import save_json, get_patient_dir, get_output_dir


class GradientDescentOptimizer:
    def __init__(self, density_array, beams_config, target_mask, oar_masks=None,
                 target_dose=70.0, max_oar_dose=50.0, learning_rate=0.05):
        self.density = density_array
        self.beams_config = beams_config
        self.target_mask = target_mask
        self.oar_masks = oar_masks or {}
        self.target_dose = target_dose
        self.max_oar_dose = max_oar_dose
        self.learning_rate = learning_rate
        self.n_beams = len(beams_config)
        
        self.beam_doses = []
        for beam in beams_config:
            dose = self._simulate_beam(beam['angle'], beam.get('energy', 6.0))
            self.beam_doses.append(dose)
        
        self.beam_doses = np.array(self.beam_doses)
    
    def _simulate_beam(self, angle, energy, n_particles=20000):
        theta = np.deg2rad(angle)
        shape = np.array(self.density.shape)
        spacing = np.array([1.0, 1.0, 3.0])
        center = shape * spacing / 2.0
        
        direction = np.array([np.sin(theta), np.cos(theta), 0.0], dtype=np.float32)
        direction /= np.linalg.norm(direction)
        
        source_pos = center - direction * 1000.0
        dose = np.zeros(shape, dtype=np.float32)
        
        for _ in range(n_particles):
            x, y, z = source_pos.copy()
            e = energy
            
            while e > 0.1:
                step_length = np.random.exponential(2.0)
                
                x += direction[0] * step_length * 5
                y += direction[1] * step_length * 5
                z += direction[2] * step_length * 5
                
                ix = int(x / spacing[0] + 0.5)
                iy = int(y / spacing[1] + 0.5)
                iz = int(z / spacing[2] + 0.5)
                
                if 0 <= ix < shape[0] and 0 <= iy < shape[1] and 0 <= iz < shape[2]:
                    dens = self.density[ix, iy, iz]
                    energy_loss = 0.5 * dens * step_length
                    dose[ix, iy, iz] += energy_loss
                    e -= energy_loss
                    
                    direction += np.random.randn(3) * 0.03
                    direction /= np.linalg.norm(direction)
                else:
                    break
        
        max_d = np.max(dose)
        if max_d > 0:
            dose = dose / max_d * 100.0
        
        return dose
    
    def compute_total_dose(self, weights):
        total = np.tensordot(weights, self.beam_doses, axes=1)
        return total
    
    def compute_loss(self, weights):
        total_dose = self.compute_total_dose(weights)
        
        target_doses = total_dose[self.target_mask]
        target_loss = np.mean((target_doses - self.target_dose) ** 2)
        
        coverage = np.sum(target_doses >= self.target_dose * 0.95) / len(target_doses)
        
        oar_loss = 0.0
        oar_violations = 0
        for mask in self.oar_masks.values():
            oar_doses = total_dose[mask]
            max_oar = np.max(oar_doses) if len(oar_doses) > 0 else 0
            if max_oar > self.max_oar_dose:
                oar_loss += (max_oar - self.max_oar_dose) ** 2
                oar_violations += 1
        
        weight_penalty = 0.01 * np.sum(weights ** 2)
        
        total_loss = target_loss + 5.0 * oar_loss + weight_penalty
        
        return total_loss, coverage, oar_violations
    
    def compute_gradient(self, weights, epsilon=1e-4):
        grad = np.zeros(self.n_beams)
        
        for i in range(self.n_beams):
            w_plus = weights.copy()
            w_plus[i] += epsilon
            loss_plus, _, _ = self.compute_loss(w_plus)
            
            w_minus = weights.copy()
            w_minus[i] -= epsilon
            loss_minus, _, _ = self.compute_loss(w_minus)
            
            grad[i] = (loss_plus - loss_minus) / (2 * epsilon)
        
        return grad
    
    def optimize(self, n_iterations=50, verbose=True):
        weights = np.ones(self.n_beams) / self.n_beams
        history = []
        
        start_time = time.time()
        
        for iteration in range(n_iterations):
            loss, coverage, oar_violations = self.compute_loss(weights)
            
            grad = self.compute_gradient(weights)
            
            weights = weights - self.learning_rate * grad
            weights = np.clip(weights, 0.1, 2.0)
            weights = weights / np.sum(weights) * self.n_beams * 0.5
            
            history.append({
                'iteration': iteration,
                'loss': float(loss),
                'coverage': float(coverage * 100),
                'oar_violations': oar_violations,
                'weights': weights.tolist()
            })
            
            if verbose and iteration % 10 == 0:
                print(f"Iter {iteration:3d}: loss={loss:.2f}, coverage={coverage*100:.1f}%, oar_violations={oar_violations}")
                print(f"  weights: {weights}")
        
        elapsed = time.time() - start_time
        
        if verbose:
            print(f"\nOptimization completed in {elapsed:.2f}s")
            print(f"Final weights: {weights}")
        
        return weights, history


class GeneticOptimizer:
    def __init__(self, density_array, beams_config, target_mask, oar_masks=None,
                 target_dose=70.0, max_oar_dose=50.0, population_size=20):
        self.density = density_array
        self.beams_config = beams_config
        self.target_mask = target_mask
        self.oar_masks = oar_masks or {}
        self.target_dose = target_dose
        self.max_oar_dose = max_oar_dose
        self.population_size = population_size
        self.n_beams = len(beams_config)
        
        self.beam_doses = []
        for beam in beams_config:
            dose = self._simulate_beam(beam['angle'], beam.get('energy', 6.0))
            self.beam_doses.append(dose)
        
        self.beam_doses = np.array(self.beam_doses)
    
    def _simulate_beam(self, angle, energy, n_particles=10000):
        theta = np.deg2rad(angle)
        shape = np.array(self.density.shape)
        spacing = np.array([1.0, 1.0, 3.0])
        center = shape * spacing / 2.0
        
        direction = np.array([np.sin(theta), np.cos(theta), 0.0], dtype=np.float32)
        direction /= np.linalg.norm(direction)
        
        source_pos = center - direction * 1000.0
        dose = np.zeros(shape, dtype=np.float32)
        
        for _ in range(n_particles):
            x, y, z = source_pos.copy()
            e = energy
            
            while e > 0.1:
                step_length = np.random.exponential(2.0)
                
                x += direction[0] * step_length * 5
                y += direction[1] * step_length * 5
                z += direction[2] * step_length * 5
                
                ix = int(x / spacing[0] + 0.5)
                iy = int(y / spacing[1] + 0.5)
                iz = int(z / spacing[2] + 0.5)
                
                if 0 <= ix < shape[0] and 0 <= iy < shape[1] and 0 <= iz < shape[2]:
                    dens = self.density[ix, iy, iz]
                    energy_loss = 0.5 * dens * step_length
                    dose[ix, iy, iz] += energy_loss
                    e -= energy_loss
                    
                    direction += np.random.randn(3) * 0.03
                    direction /= np.linalg.norm(direction)
                else:
                    break
        
        max_d = np.max(dose)
        if max_d > 0:
            dose = dose / max_d * 100.0
        
        return dose
    
    def compute_fitness(self, weights):
        total_dose = np.tensordot(weights, self.beam_doses, axes=1)
        
        target_doses = total_dose[self.target_mask]
        coverage = np.sum(target_doses >= self.target_dose * 0.95) / len(target_doses)
        
        oar_penalty = 0.0
        for mask in self.oar_masks.values():
            oar_doses = total_dose[mask]
            max_oar = np.max(oar_doses) if len(oar_doses) > 0 else 0
            if max_oar > self.max_oar_dose:
                oar_penalty += (max_oar - self.max_oar_dose) / self.max_oar_dose
        
        fitness = coverage * 100 - oar_penalty * 50
        return max(0.1, fitness)
    
    def optimize(self, n_generations=30, verbose=True):
        population = np.random.rand(self.population_size, self.n_beams) * 0.5 + 0.5
        
        best_weights = None
        best_fitness = 0
        history = []
        
        start_time = time.time()
        
        for gen in range(n_generations):
            fitness = np.array([self.compute_fitness(ind) for ind in population])
            
            best_idx = np.argmax(fitness)
            if fitness[best_idx] > best_fitness:
                best_fitness = fitness[best_idx]
                best_weights = population[best_idx].copy()
            
            history.append({
                'generation': gen,
                'best_fitness': float(best_fitness),
                'mean_fitness': float(np.mean(fitness))
            })
            
            if verbose and gen % 5 == 0:
                print(f"Gen {gen:3d}: best_fitness={best_fitness:.2f}, mean_fitness={np.mean(fitness):.2f}")
                print(f"  best_weights: {best_weights}")
            
            parents = []
            for _ in range(self.population_size):
                i, j = np.random.choice(self.population_size, 2, p=fitness/fitness.sum())
                parents.append(population[i] if fitness[i] > fitness[j] else population[j])
            
            new_population = []
            for i in range(0, self.population_size, 2):
                p1, p2 = parents[i], parents[i+1]
                crossover = np.random.rand(self.n_beams) < 0.5
                c1 = np.where(crossover, p1, p2)
                c2 = np.where(crossover, p2, p1)
                
                c1 += np.random.randn(self.n_beams) * 0.1
                c2 += np.random.randn(self.n_beams) * 0.1
                
                c1 = np.clip(c1, 0.1, 2.0)
                c2 = np.clip(c2, 0.1, 2.0)
                
                new_population.append(c1)
                new_population.append(c2)
            
            population = np.array(new_population)[:self.population_size]
        
        elapsed = time.time() - start_time
        
        if verbose:
            print(f"\nOptimization completed in {elapsed:.2f}s")
            print(f"Best fitness: {best_fitness:.2f}")
            print(f"Best weights: {best_weights}")
        
        return best_weights, history


if __name__ == '__main__':
    patient_id = sys.argv[1] if len(sys.argv) > 1 else 'demo'
    method = sys.argv[2] if len(sys.argv) > 2 else 'gradient'
    
    print(f"Running {method} optimization for patient {patient_id}")
    
    output_dir = get_output_dir(patient_id)
    density_path = output_dir / 'density.npy'
    
    if density_path.exists():
        density = np.load(density_path)
    else:
        from utils.helpers import generate_dummy_ct
        density = generate_dummy_ct()
        from density.assign import hu_to_density
        density = hu_to_density(density)
    
    target_mask = np.zeros_like(density, dtype=bool)
    cx, cy, cz = density.shape[0]//2, density.shape[1]//2, density.shape[2]//2
    r = 15
    for z in range(cz-r, cz+r):
        for y in range(cy-r, cy+r):
            for x in range(cx-r, cx+r):
                if (x-cx)**2 + (y-cy)**2 + (z-cz)**2 < r*r:
                    target_mask[x, y, z] = True
    
    beams = [
        {'angle': 0, 'energy': 6.0},
        {'angle': 90, 'energy': 6.0},
        {'angle': 180, 'energy': 6.0},
        {'angle': 270, 'energy': 6.0},
    ]
    
    if method == 'genetic':
        optimizer = GeneticOptimizer(density, beams, target_mask)
        weights, history = optimizer.optimize(n_generations=20)
    else:
        optimizer = GradientDescentOptimizer(density, beams, target_mask)
        weights, history = optimizer.optimize(n_iterations=30)
    
    result = {
        'patient_id': patient_id,
        'method': method,
        'optimized_weights': weights.tolist(),
        'history': history,
        'status': 'completed'
    }
    
    save_json(result, output_dir / 'optimization_result.json')
    print(f"\nOptimization result saved to {output_dir / 'optimization_result.json'}")
