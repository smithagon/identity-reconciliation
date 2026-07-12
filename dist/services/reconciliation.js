"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.reconcileIdentity = reconcileIdentity;
const prisma_1 = require("../prisma");
async function reconcileIdentity(req) {
    const { email, phoneNumber } = req;
    // Validation: both fields can be empty/null, which is invalid.
    if (!email && !phoneNumber) {
        throw new Error("temporal_flux_detected: Both email and phoneNumber are empty.");
    }
    // 1. Find all active matching contacts (excluding soft deleted)
    const matches = await prisma_1.prisma.contact.findMany({
        where: {
            OR: [
                email ? { email } : {},
                phoneNumber ? { phoneNumber } : {}
            ].filter(cond => Object.keys(cond).length > 0),
            deletedAt: null
        }
    });
    // 2. If no matching contacts are found, create a new primary contact
    if (matches.length === 0) {
        const newContact = await prisma_1.prisma.contact.create({
            data: {
                email: email || null,
                phoneNumber: phoneNumber || null,
                linkPrecedence: 'primary',
                linkedId: null
            }
        });
        return {
            contact: {
                primaryContactId: newContact.id,
                emails: email ? [email] : [],
                phoneNumbers: phoneNumber ? [phoneNumber] : [],
                secondaryContactIds: []
            }
        };
    }
    // 3. Find unique primary contacts for all matches
    const findPrimaryId = async (contactId) => {
        const contact = await prisma_1.prisma.contact.findUnique({ where: { id: contactId } });
        if (!contact || contact.deletedAt)
            return contactId;
        if (contact.linkPrecedence === 'primary')
            return contact.id;
        if (contact.linkedId)
            return findPrimaryId(contact.linkedId);
        return contact.id;
    };
    const primaryIdsSet = new Set();
    for (const m of matches) {
        const pId = await findPrimaryId(m.id);
        primaryIdsSet.add(pId);
    }
    const primaryIds = Array.from(primaryIdsSet);
    // Fetch all matching primary contacts
    let primaryContacts = await prisma_1.prisma.contact.findMany({
        where: { id: { in: primaryIds }, deletedAt: null }
    });
    if (primaryContacts.length === 0) {
        // Fallback in case of inconsistent state
        const newContact = await prisma_1.prisma.contact.create({
            data: {
                email: email || null,
                phoneNumber: phoneNumber || null,
                linkPrecedence: 'primary',
                linkedId: null
            }
        });
        return {
            contact: {
                primaryContactId: newContact.id,
                emails: email ? [email] : [],
                phoneNumbers: phoneNumber ? [phoneNumber] : [],
                secondaryContactIds: []
            }
        };
    }
    // Sort primary contacts by createdAt ascending (oldest is the master primary)
    primaryContacts.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
    const oldestPrimary = primaryContacts[0];
    const oldestPrimaryId = oldestPrimary.id;
    // 4. Merge primary contacts if more than one distinct primary group was found
    if (primaryContacts.length > 1) {
        const secondaryPrimaries = primaryContacts.slice(1);
        const secondaryPrimaryIds = secondaryPrimaries.map((c) => c.id);
        // Update the newer primary contacts to be secondary and link to the oldest primary
        await prisma_1.prisma.contact.updateMany({
            where: { id: { in: secondaryPrimaryIds } },
            data: {
                linkPrecedence: 'secondary',
                linkedId: oldestPrimaryId,
                updatedAt: new Date()
            }
        });
        // Flatten existing secondary links to point directly to the oldest primary contact
        await prisma_1.prisma.contact.updateMany({
            where: { linkedId: { in: secondaryPrimaryIds } },
            data: {
                linkedId: oldestPrimaryId,
                updatedAt: new Date()
            }
        });
    }
    // 5. Check if the incoming request introduces new information to be stored
    // Fetch all active contacts belonging to the oldest primary group
    const allLinked = await prisma_1.prisma.contact.findMany({
        where: {
            OR: [
                { id: oldestPrimaryId },
                { linkedId: oldestPrimaryId }
            ],
            deletedAt: null
        }
    });
    const existingEmails = new Set(allLinked.map((c) => c.email).filter(Boolean));
    const existingPhones = new Set(allLinked.map((c) => c.phoneNumber).filter(Boolean));
    if (email && phoneNumber) {
        const hasEmail = existingEmails.has(email);
        const hasPhone = existingPhones.has(phoneNumber);
        if (!hasEmail || !hasPhone) {
            // Create a new secondary contact for this new combination
            const newSecondary = await prisma_1.prisma.contact.create({
                data: {
                    email,
                    phoneNumber,
                    linkPrecedence: 'secondary',
                    linkedId: oldestPrimaryId
                }
            });
            allLinked.push(newSecondary);
            existingEmails.add(email);
            existingPhones.add(phoneNumber);
        }
    }
    // 6. Format response payload
    const primaryContactRecord = allLinked.find((c) => c.id === oldestPrimaryId) || oldestPrimary;
    const emailsOrdered = new Set();
    if (primaryContactRecord.email) {
        emailsOrdered.add(primaryContactRecord.email);
    }
    for (const c of allLinked) {
        if (c.email)
            emailsOrdered.add(c.email);
    }
    const phonesOrdered = new Set();
    if (primaryContactRecord.phoneNumber) {
        phonesOrdered.add(primaryContactRecord.phoneNumber);
    }
    for (const c of allLinked) {
        if (c.phoneNumber)
            phonesOrdered.add(c.phoneNumber);
    }
    const secondaryIds = allLinked
        .map((c) => c.id)
        .filter((id) => id !== oldestPrimaryId);
    const uniqueSecondaryIds = Array.from(new Set(secondaryIds));
    return {
        contact: {
            primaryContactId: oldestPrimaryId,
            emails: Array.from(emailsOrdered),
            phoneNumbers: Array.from(phonesOrdered),
            secondaryContactIds: uniqueSecondaryIds
        }
    };
}
