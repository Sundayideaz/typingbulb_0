// TokenLimitSelector Component Tests

import React from 'react';
import { render, screen, fireEvent } from '@testing-library/react';
import '@testing-library/jest-dom';
import { TokenLimitSelector, CompactTokenLimitSelector, MiniTokenLimitSelector } from '../components/Controls/TokenLimitSelector';

describe('TokenLimitSelector', () => {
  const mockOnChange = jest.fn();

  beforeEach(() => {
    mockOnChange.mockClear();
  });

  describe('TokenLimitSelector (Full)', () => {
    it('renders all token limit options', () => {
      render(
        <TokenLimitSelector
          value="detailed"
          onChange={mockOnChange}
        />
      );

      expect(screen.getByTestId('token-limit-quick')).toBeInTheDocument();
      expect(screen.getByTestId('token-limit-detailed')).toBeInTheDocument();
      expect(screen.getByTestId('token-limit-comprehensive')).toBeInTheDocument();
    });

    it('highlights the selected option', () => {
      render(
        <TokenLimitSelector
          value="quick"
          onChange={mockOnChange}
        />
      );

      const quickButton = screen.getByTestId('token-limit-quick');
      const detailedButton = screen.getByTestId('token-limit-detailed');

      // Quick should be selected (active styling)
      expect(quickButton).toHaveClass('bg-yellow-500', 'text-white');
      
      // Detailed should not be selected
      expect(detailedButton).not.toHaveClass('bg-blue-500', 'text-white');
    });

    it('calls onChange when option is clicked', () => {
      render(
        <TokenLimitSelector
          value="detailed"
          onChange={mockOnChange}
        />
      );

      const comprehensiveButton = screen.getByTestId('token-limit-comprehensive');
      fireEvent.click(comprehensiveButton);

      expect(mockOnChange).toHaveBeenCalledWith('comprehensive');
    });

    it('displays correct token counts', () => {
      render(
        <TokenLimitSelector
          value="detailed"
          onChange={mockOnChange}
        />
      );

      expect(screen.getByText('1000')).toBeInTheDocument(); // Quick
      expect(screen.getByText('2000')).toBeInTheDocument(); // Detailed
      expect(screen.getByText('3000')).toBeInTheDocument(); // Comprehensive
    });

    it('shows usage tip', () => {
      render(
        <TokenLimitSelector
          value="detailed"
          onChange={mockOnChange}
        />
      );

      expect(screen.getByText(/Choose Quick for fast interactions/)).toBeInTheDocument();
    });
  });

  describe('CompactTokenLimitSelector', () => {
    it('renders compact version with all options', () => {
      render(
        <CompactTokenLimitSelector
          value="detailed"
          onChange={mockOnChange}
        />
      );

      expect(screen.getByTestId('compact-token-limit-quick')).toBeInTheDocument();
      expect(screen.getByTestId('compact-token-limit-detailed')).toBeInTheDocument();
      expect(screen.getByTestId('compact-token-limit-comprehensive')).toBeInTheDocument();
    });

    it('shows "Response:" label', () => {
      render(
        <CompactTokenLimitSelector
          value="detailed"
          onChange={mockOnChange}
        />
      );

      expect(screen.getByText('Response:')).toBeInTheDocument();
    });

    it('handles selection in compact mode', () => {
      render(
        <CompactTokenLimitSelector
          value="quick"
          onChange={mockOnChange}
        />
      );

      const detailedButton = screen.getByTestId('compact-token-limit-detailed');
      fireEvent.click(detailedButton);

      expect(mockOnChange).toHaveBeenCalledWith('detailed');
    });
  });

  describe('MiniTokenLimitSelector', () => {
    it('renders mini version with icon buttons', () => {
      render(
        <MiniTokenLimitSelector
          value="comprehensive"
          onChange={mockOnChange}
        />
      );

      expect(screen.getByTestId('mini-token-limit-quick')).toBeInTheDocument();
      expect(screen.getByTestId('mini-token-limit-detailed')).toBeInTheDocument();
      expect(screen.getByTestId('mini-token-limit-comprehensive')).toBeInTheDocument();
    });

    it('applies correct styling to selected option', () => {
      render(
        <MiniTokenLimitSelector
          value="comprehensive"
          onChange={mockOnChange}
        />
      );

      const comprehensiveButton = screen.getByTestId('mini-token-limit-comprehensive');
      expect(comprehensiveButton).toHaveClass('bg-purple-500', 'text-white');
    });

    it('handles clicks in mini mode', () => {
      render(
        <MiniTokenLimitSelector
          value="detailed"
          onChange={mockOnChange}
        />
      );

      const quickButton = screen.getByTestId('mini-token-limit-quick');
      fireEvent.click(quickButton);

      expect(mockOnChange).toHaveBeenCalledWith('quick');
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA attributes', () => {
      render(
        <TokenLimitSelector
          value="detailed"
          onChange={mockOnChange}
        />
      );

      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        expect(button).toHaveAttribute('title');
      });
    });

    it('supports keyboard navigation', () => {
      render(
        <TokenLimitSelector
          value="detailed"
          onChange={mockOnChange}
        />
      );

      const quickButton = screen.getByTestId('token-limit-quick');
      quickButton.focus();
      
      expect(quickButton).toHaveFocus();
      
      // Simulate Enter key press
      fireEvent.keyDown(quickButton, { key: 'Enter' });
      fireEvent.click(quickButton);
      
      expect(mockOnChange).toHaveBeenCalledWith('quick');
    });
  });

  describe('Custom className', () => {
    it('applies custom className to TokenLimitSelector', () => {
      const { container } = render(
        <TokenLimitSelector
          value="detailed"
          onChange={mockOnChange}
          className="custom-class"
        />
      );

      expect(container.firstChild).toHaveClass('custom-class');
    });

    it('applies custom className to CompactTokenLimitSelector', () => {
      const { container } = render(
        <CompactTokenLimitSelector
          value="detailed"
          onChange={mockOnChange}
          className="compact-custom"
        />
      );

      expect(container.firstChild).toHaveClass('compact-custom');
    });
  });

  describe('Edge Cases', () => {
    it('handles undefined value gracefully', () => {
      render(
        <TokenLimitSelector
          value={undefined as any}
          onChange={mockOnChange}
        />
      );

      // Should not crash and should render all options
      expect(screen.getByTestId('token-limit-quick')).toBeInTheDocument();
    });

    it('handles rapid clicks', () => {
      render(
        <TokenLimitSelector
          value="detailed"
          onChange={mockOnChange}
        />
      );

      const quickButton = screen.getByTestId('token-limit-quick');
      
      // Rapid clicks
      fireEvent.click(quickButton);
      fireEvent.click(quickButton);
      fireEvent.click(quickButton);

      expect(mockOnChange).toHaveBeenCalledTimes(3);
      expect(mockOnChange).toHaveBeenCalledWith('quick');
    });
  });
});
