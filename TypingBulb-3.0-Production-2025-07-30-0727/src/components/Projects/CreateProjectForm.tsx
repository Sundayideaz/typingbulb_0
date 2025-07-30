import React, { useState, useCallback } from 'react';
import { Project } from './ProjectItem';

interface CreateProjectFormProps {
  onSubmit: (name: string, description: string) => Promise<Project | null>;
  onCancel: () => void;
}

export const CreateProjectForm: React.FC<CreateProjectFormProps> = ({
  onSubmit,
  onCancel
}) => {
  const [formData, setFormData] = useState({ name: '', description: '' });
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!formData.name.trim()) return;
    
    try {
      setIsSubmitting(true);
      await onSubmit(formData.name, formData.description || '');
      setFormData({ name: '', description: '' });
    } catch (error) {
      console.error('Error creating project:', error);
    } finally {
      setIsSubmitting(false);
    }
  }, [formData, onSubmit]);

  return (
    <div className="create-project-form">
      <h3>Create New Project</h3>
      <div className="form-group">
        <label htmlFor="name">Project Name</label>
        <input
          type="text"
          id="name"
          name="name"
          value={formData.name}
          onChange={handleInputChange}
          placeholder="Enter project name"
          disabled={isSubmitting}
        />
      </div>
      <div className="form-group">
        <label htmlFor="description">Description (optional)</label>
        <textarea
          id="description"
          name="description"
          value={formData.description}
          onChange={handleInputChange}
          placeholder="Enter project description"
          disabled={isSubmitting}
        />
      </div>
      <div className="form-actions">
        <button 
          className="cancel-button"
          onClick={onCancel}
          disabled={isSubmitting}
        >
          Cancel
        </button>
        <button 
          className="create-button"
          onClick={handleSubmit}
          disabled={!formData.name.trim() || isSubmitting}
        >
          {isSubmitting ? 'Creating...' : 'Create Project'}
        </button>
      </div>
    </div>
  );
};

export default CreateProjectForm;
