import React, { useState, useEffect, useCallback } from 'react';
import styles from './EmployeeSelector.module.css';

import type { User as Employee } from '../../interfaces/interfaces';

const API_BASE_URL = 'http://localhost:3000';

interface EmployeeSelectorProps {
  onEmployeeSelect: (employee: Employee) => void;
}

const EmployeeSelector: React.FC<EmployeeSelectorProps> = ({ onEmployeeSelect }) => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [selectedEmployee, setSelectedEmployee] = useState<Employee | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const fetchEmployees = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const response = await fetch(`${API_BASE_URL}/api/users`);
      if (!response.ok) {
        throw new Error('Error al obtener la lista de empleados.');
      }
      const allUsers: Employee[] = await response.json();
      
      const availableEmployees = allUsers.filter(user => 
        user.role === 'administrador' || user.role === 'empleado'
      );

      setEmployees(availableEmployees);
    } catch (err) {
      setError((err as Error).message);
      console.error('Error fetching employees:', err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchEmployees();
  }, [fetchEmployees]);


  const handleSelect = (employee: Employee) => {
    setSelectedEmployee(employee);
  };

  const handleConfirmSelection = () => {
    if (selectedEmployee) {
      onEmployeeSelect(selectedEmployee);
    } else {
      alert('Por favor, selecciona un empleado para continuar.');
    }
  };
  
  if (loading) {
    return (
      <div className={styles.employeeSelectorContainer}>
        <p>Cargando lista de empleados...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.employeeSelectorContainer}>
        <p className={styles.errorMessage}>Error: {error}</p>
      </div>
    );
  }

  return (
    <div className={styles.employeeSelectorContainer}>
      <h2>Seleccion de Empleado</h2>
      <p className={styles.introText}>
        Favor de elegir el empleado que realizará el pesaje.
      </p>

      <div className={styles.employeeGrid}>
        {employees.length > 0 ? (
          employees.map((employee) => (
            <div
              key={employee.id}
              className={`${styles.employeeCard} ${selectedEmployee?.id === employee.id ? styles.employeeCardSelected : ''}`}
              onClick={() => handleSelect(employee)}
            >
              <div className={styles.employeeAvatar}>
                <i className="fa-solid fa-user-circle fa-2x"></i>
              </div>
              <h4 className={styles.employeeName}>{employee.username}</h4>
              <p className={styles.employeeRole}>{employee.role}</p>
            </div>
          ))
        ) : (
          <p>No se encontraron empleados disponibles. Por favor, contacta al administrador.</p>
        )}
      </div>

      <div className={styles.actionButtons}>
        <button
          className={styles.confirmButton}
          onClick={handleConfirmSelection}
          disabled={!selectedEmployee}
        >
          Confirmar y Continuar
        </button>
      </div>
    </div>
  );
};

export default EmployeeSelector;