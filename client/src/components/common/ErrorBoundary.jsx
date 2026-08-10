import { Component } from 'react';
import { Card } from '../ui/Card';

export default class ErrorBoundary extends Component {
    constructor(props) {
        super(props);
        this.state = { hasError: false };
    }
    static getDerivedStateFromError() {
        return { hasError: true };
    }

    render() {
        if (this.state.hasError) {
            return (
                <div className='min-h-screen flex items-center justify-center'>
                    <Card className='p-6'>
                        <h1 className='text-xl font-semibold'>Something went wrong</h1>
                    </Card>
                </div>
            );
        }
        return this.props.children;
    }
}