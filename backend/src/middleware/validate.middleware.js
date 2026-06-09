const { validationResult } = require('express-validator');

const validate = validations => {
    return async (req, res, next) => {
        // Run all validations
        await Promise.all(validations.map(validation => validation.run(req)));

        console.log('Validating request:', req.body);

        const errors = validationResult(req);
        if (errors.isEmpty()) {
            return next();
        }

        // Format errors
        const formattedErrors = errors.array().reduce((acc, error) => {
            // express-validator v7 uses `path`, older versions use `param`
            const field = error.path || error.param || 'unknown';
            if (!acc[field]) {
                acc[field] = [];
            }
            acc[field].push(error.msg);
            return acc;
        }, {});

        console.error('Validation errors:', formattedErrors);

        return res.status(400).json({
            message: 'Validation failed',
            errors: formattedErrors
        });
    };
};

const sanitizeOutput = (data, allowedFields) => {
    if (Array.isArray(data)) {
        return data.map(item => sanitizeOutput(item, allowedFields));
    }

    if (typeof data !== 'object' || data === null) {
        return data;
    }

    const sanitized = {};
    allowedFields.forEach(field => {
        if (field.includes('.')) {
            const [parent, child] = field.split('.');
            if (data[parent]) {
                if (!sanitized[parent]) {
                    sanitized[parent] = {};
                }
                sanitized[parent][child] = data[parent][child];
            }
        } else if (data[field] !== undefined) {
            sanitized[field] = data[field];
        }
    });

    return sanitized;
};

const escapeRegex = (string) => {
    return string.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&');
};

module.exports = {
    validate,
    sanitizeOutput,
    escapeRegex
};