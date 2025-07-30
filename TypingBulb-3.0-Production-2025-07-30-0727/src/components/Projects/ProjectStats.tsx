import React, { useMemo } from 'react';
import { Project } from './ProjectItem';

interface ProjectStatsProps {
  projects: Project[];
}

export const ProjectStats: React.FC<ProjectStatsProps> = ({ projects }) => {
  const stats = useMemo(() => {
    if (!projects || projects.length === 0) return null;
    
    const totalNodes = projects.reduce((sum, p) => 
      sum + (p?.networkState?.nodes?.length || 0), 0);
    
    const totalConnections = projects.reduce((sum, p) => 
      sum + (p?.networkState?.connections?.length || 0), 0);
    
    const totalScenarios = projects.reduce((sum, p) => 
      sum + (p?.networkState?.scenarios?.length || 0), 0);
    
    return {
      projectCount: projects.length,
      nodeCount: totalNodes,
      connectionCount: totalConnections,
      scenarioCount: totalScenarios
    };
  }, [projects]);

  if (!stats) return null;

  return (
    <div className="stats-container">
      <div className="stat-item">
        <span className="stat-value">{stats.projectCount}</span>
        <span className="stat-label">Projects</span>
      </div>
      <div className="stat-item">
        <span className="stat-value">{stats.nodeCount}</span>
        <span className="stat-label">Nodes</span>
      </div>
      <div className="stat-item">
        <span className="stat-value">{stats.connectionCount}</span>
        <span className="stat-label">Connections</span>
      </div>
      <div className="stat-item">
        <span className="stat-value">{stats.scenarioCount}</span>
        <span className="stat-label">Scenarios</span>
      </div>
    </div>
  );
};

export default ProjectStats;
