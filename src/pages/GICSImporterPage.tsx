import React from 'react';
import { Container, Typography, Box, Breadcrumbs, Link } from '@mui/material';
import { Link as RouterLink } from 'react-router-dom';
import GICSImporter from '../components/Management/GICSImporter';

const GICSImporterPage: React.FC = () => {
  return (
    <Container maxWidth="lg" sx={{ py: 4 }}>
      <Box sx={{ mb: 4 }}>
        <Breadcrumbs aria-label="breadcrumb">
          <Link component={RouterLink} to="/" color="inherit">
            Home
          </Link>
          <Link component={RouterLink} to="/workspace" color="inherit">
            Workspace
          </Link>
          <Typography color="text.primary">GICS Importer</Typography>
        </Breadcrumbs>
      </Box>
      
      <Typography variant="h4" component="h1" gutterBottom>
        GICS Data Importer
      </Typography>
      
      <Typography variant="body1" paragraph>
        Import your GICS (Global Industry Classification Standard) data to create keyword categories and company keywords.
        This tool will create a hierarchical structure of sectors, industry groups, industries, and sub-industries,
        along with company names and ticker symbols as keywords.
      </Typography>
      
      <GICSImporter />
    </Container>
  );
};

export default GICSImporterPage;
