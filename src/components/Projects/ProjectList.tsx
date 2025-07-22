import React from 'react';
import ProjectItem, { Project } from './ProjectItem';

interface ProjectListProps {
  projects: Project[];
  currentProjectId?: string;
  onSelectProject: (id: string) => void;
  onExportProject?: (id: string) => Promise<string>;
  onDuplicateProject?: (id: string) => Promise<Project | null>;
  onDeleteProject?: (id: string) => Promise<boolean>;
}

export const ProjectList: React.FC<ProjectListProps> = ({
  projects,
  currentProjectId,
  onSelectProject,
  onExportProject,
  onDuplicateProject,
  onDeleteProject
}) => {
  if (!projects || projects.length === 0) {
    return (
      <div className="no-projects">
        <p>No projects found. Create a new project to get started.</p>
      </div>
    );
  }

  return (
    <div className="projects-list">
      {projects.map(project => (
        <ProjectItem
          key={project.id}
          project={project}
          isActive={currentProjectId === project.id}
          onSelect={onSelectProject}
          onExport={onExportProject}
          onDuplicate={onDuplicateProject}
          onDelete={onDeleteProject}
        />
      ))}
    </div>
  );
};

export default ProjectList;
