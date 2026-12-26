import { ConvexHttpClient } from 'convex/browser';
import { api } from '../convex/_generated/api.js';

const url = process.env.VITE_CONVEX_URL || 'https://clear-frog-565.eu-west-1.convex.cloud';
const client = new ConvexHttpClient(url);

const stamp = Date.now();
const creatorEmail = `market-test-creator-${stamp}@ewin.test`;
const clientEmail = `market-test-client-${stamp}@ewin.test`;
const password = 'TestPass12345!';

function log(step, value) {
	console.log(`✓ ${step}`, value === undefined ? '' : JSON.stringify(value));
}

async function main() {
	// 1. Sign up creator + client.
	await client.action(api.auth.signup, { name: 'Test Creator', email: creatorEmail, password, accountType: 'creator' });
	await client.action(api.auth.signup, { name: 'Test Client', email: clientEmail, password, accountType: 'client' });
	const creatorLogin = await client.action(api.auth.login, { email: creatorEmail, password });
	const clientLogin = await client.action(api.auth.login, { email: clientEmail, password });
	log('signup + login', { creator: creatorLogin.accountType, client: clientLogin.accountType });

	// 2. Subscription gate: cannot create brand before paying.
	let blocked = false;
	try {
		await client.mutation(api.marketplace.createBrand, { ownerEmail: creatorEmail, name: 'Blocked', description: 'x' });
	} catch (err) {
		blocked = /subscription/i.test(String(err?.data ?? err?.message ?? err));
	}
	if (!blocked) throw new Error('Subscription gate did not block an unpaid seller');
	log('subscription gate blocks unpaid seller');

	// 3. Pay ₦10,000 in test mode (Paystack key is not configured here).
	const subInit = await client.action(api.marketplace.initializeSubscriptionPayment, { email: creatorEmail });
	if (subInit.amountKobo !== 1_000_000) throw new Error('Subscription amount is not ₦10,000');
	await client.action(api.marketplace.verifySubscriptionPayment, { email: creatorEmail, reference: subInit.reference });
	const sub = await client.query(api.marketplace.getSubscription, { email: creatorEmail });
	if (!sub.active) throw new Error('Subscription did not activate');
	log('₦10,000 subscription active', sub.currentPeriodEnd);

	// 4. Create brand, upload material, create offer.
	const brandId = await client.mutation(api.marketplace.createBrand, {
		ownerEmail: creatorEmail,
		name: `Test Brand ${stamp}`,
		description: 'Skincare brand for young professionals in Lagos. Natural shea butter products.',
		websiteUrl: 'https://example.com/testbrand',
		youtubeUrl: 'https://youtube.com/watch?v=test',
		category: 'Beauty'
	});
	await client.mutation(api.marketplace.addBrandUpload, {
		brandId,
		ownerEmail: creatorEmail,
		kind: 'youtube',
		title: 'Brand launch video',
		url: 'https://youtube.com/watch?v=test',
		description: 'Founder explains the shea butter range.'
	});
	const offerId = await client.mutation(api.marketplace.createOffer, {
		brandId,
		ownerEmail: creatorEmail,
		title: '3 promo videos + poster',
		description: 'Short promo content built from the brand details and uploaded material.',
		priceKobo: 5_000_000,
		deliverableType: 'Video + poster + copy pack',
		approvalHours: 12
	});
	const publicBrands = await client.query(api.marketplace.listMarketplaceBrands, {});
	if (!publicBrands.some((b) => b.brand._id === brandId)) throw new Error('Brand not listed in marketplace');
	log('brand + upload + offer published', { brandId, offerId });

	// 5. Client creates order; MOU is generated.
	const orderId = await client.mutation(api.marketplace.createOrder, { offerId, buyerEmail: clientEmail });
	let orderData = await client.query(api.marketplace.getOrder, { orderId });
	if (orderData.order.status !== 'mou_pending' || !orderData.mou.body.includes('MEMORANDUM OF UNDERSTANDING')) {
		throw new Error('Order/MOU not created correctly');
	}
	log('order + MOU generated', { status: orderData.order.status, platformFee: orderData.order.platformFeeKobo, sellerAmount: orderData.order.sellerAmountKobo });
	if (orderData.order.platformFeeKobo !== 1_250_000 || orderData.order.sellerAmountKobo !== 3_750_000) {
		throw new Error('75/25 split is wrong');
	}
	log('75/25 split correct (seller ₦37,500 / platform ₦12,500)');

	// 6. Both parties sign MOU.
	await client.mutation(api.marketplace.signMou, { orderId, email: clientEmail, role: 'buyer', name: 'Test Client' });
	await client.mutation(api.marketplace.signMou, { orderId, email: creatorEmail, role: 'seller', name: 'Test Creator' });
	orderData = await client.query(api.marketplace.getOrder, { orderId });
	if (orderData.order.status !== 'pending_payment') throw new Error('Order did not move to pending_payment after both signatures');
	log('both parties signed MOU', orderData.order.status);

	// 7. Payment (test mode) triggers content generation.
	const payInit = await client.action(api.marketplace.initializeOrderPayment, { orderId, buyerEmail: clientEmail });
	await client.action(api.marketplace.verifyOrderPayment, { orderId, reference: payInit.reference, buyerEmail: clientEmail });
	let delivered = false;
	for (let i = 0; i < 30; i++) {
		await new Promise((r) => setTimeout(r, 500));
		orderData = await client.query(api.marketplace.getOrder, { orderId });
		if (orderData.order.status === 'delivered' && orderData.order.deliverable) {
			delivered = true;
			break;
		}
	}
	if (!delivered) throw new Error(`Content was not generated (status ${orderData.order.status})`);
	const d = orderData.order.deliverable;
	if (!d.script.includes('Test Brand') || !d.posterSvg.includes('<svg')) throw new Error('Deliverable content is not brand-specific');
	log('AI content generated and delivered', { title: d.title, captions: d.captions.length, hashtags: d.hashtags.length, approvalDeadline: orderData.order.approvalDeadline });

	// 8. Client approves -> funds release 75/25.
	await client.mutation(api.marketplace.approveOrder, { orderId, buyerEmail: clientEmail });
	orderData = await client.query(api.marketplace.getOrder, { orderId });
	if (orderData.order.status !== 'released') throw new Error('Order not released after approval');
	log('client approved; order released', orderData.order.status);

	// 9. Seller wallet + withdrawal.
	const wallet = await client.query(api.marketplace.wallet, { email: creatorEmail });
	if (wallet.balanceKobo !== 3_750_000) throw new Error(`Wallet balance wrong: ${wallet.balanceKobo}`);
	log('seller wallet credited ₦37,500');
	const withdrawalId = await client.mutation(api.marketplace.requestWithdrawal, {
		userEmail: creatorEmail,
		amountKobo: 2_000_000,
		bankName: 'Test Bank',
		accountNumber: '0123456789',
		accountName: 'Test Creator'
	});
	const walletAfter = await client.query(api.marketplace.wallet, { email: creatorEmail });
	if (walletAfter.balanceKobo !== 1_750_000) throw new Error('Withdrawal did not debit balance');
	log('withdrawal requested; balance now ₦17,500');
	await client.mutation(api.marketplace.adminProcessWithdrawal, { adminEmail: 'omaledanjumaogale@gmail.com', withdrawalId, approve: true });
	const walletPaid = await client.query(api.marketplace.wallet, { email: creatorEmail });
	if (walletPaid.withdrawals[0].status !== 'paid') throw new Error('Withdrawal not marked paid');
	log('admin marked withdrawal paid');

	// 10. Admin data visible.
	const admin = await client.query(api.marketplace.adminData, {});
	if (!admin.orders.some((o) => o._id === orderId)) throw new Error('Admin console does not show the order');
	log('admin console data includes order', { released: admin.stats.releasedOrders, grossKobo: admin.stats.grossKobo });

	// Clean up: hide the test brand from the public marketplace.
	await client.mutation(api.marketplace.setBrandStatus, { brandId, ownerEmail: creatorEmail, status: 'draft' });
	log('test brand hidden from marketplace');
	console.log('\nALL MARKETPLACE CHECKS PASSED');
}

main().catch((err) => {
	console.error('✗ FAILED:', err?.message ?? err);
	if (err?.data) console.error(err.data);
	process.exit(1);
});
