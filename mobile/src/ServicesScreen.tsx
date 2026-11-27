import { useCallback, useEffect, useState } from 'react';
import { Modal, Text, View } from 'react-native';
import { apiRequest, jsonBody } from './api';
import { shortDate, variantLabel } from './format';
import type { Product, ServiceOrder } from './types';
import { Button, Card, Empty, Field, MoneyText, Notice, Page, Row, SectionTitle, SelectField, Stat, colors } from './ui';

type MaterialDraft = {
  productId: string;
  variantId: string;
  productName: string;
  variantName: string;
  sku: string;
  costPrice: number;
  available: number;
  quantity: string;
};

export function ServicesScreen() {
  const [services, setServices] = useState<ServiceOrder[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [editor, setEditor] = useState(false);
  const [description, setDescription] = useState('');
  const [serviceCharge, setServiceCharge] = useState('');
  const [materials, setMaterials] = useState<MaterialDraft[]>([]);
  const [selection, setSelection] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const [serviceList, productList] = await Promise.all([
        apiRequest<ServiceOrder[]>('/services'),
        apiRequest<Product[]>('/products'),
      ]);
      setServices(serviceList);
      setProducts(productList);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not load services.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  const options = products.flatMap((product) => product.variants
    .filter((variant) => variant.quantity > 0)
    .map((variant) => ({
      key: `${product._id}:${variant._id}`,
      product,
      variant,
    })));
  const materialCost = materials.reduce(
    (total, material) => total + material.costPrice * Number(material.quantity || 0),
    0,
  );
  const charge = Number(serviceCharge);

  async function startNewService() {
    setBusy(true);
    setError('');
    try {
      const productList = await apiRequest<Product[]>('/products');
      setProducts(productList);
      setDescription('');
      setServiceCharge('');
      setMaterials([]);
      setSelection('');
      setEditor(true);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not refresh products before starting a service.');
    } finally {
      setBusy(false);
    }
  }

  function addMaterial() {
    const option = options.find((item) => item.key === selection);
    if (!option) {
      setError('Select an in-stock material first.');
      return;
    }
    setError('');
    const current = materials.find((item) => item.variantId === option.variant._id);
    if (current) {
      const nextQuantity = Number(current.quantity) + 1;
      if (nextQuantity > option.variant.quantity) {
        setError(`Only ${option.variant.quantity} ${option.variant.unit ?? 'pcs'} of ${option.variant.sku} are in stock.`);
        return;
      }
      setMaterials((items) => items.map((item) => item.variantId === current.variantId
        ? { ...item, quantity: String(nextQuantity) }
        : item));
      return;
    }

    setMaterials((items) => [...items, {
      productId: option.product._id,
      variantId: option.variant._id,
      productName: option.product.name,
      variantName: variantLabel(option.variant),
      sku: option.variant.sku,
      costPrice: option.variant.costPrice,
      available: option.variant.quantity,
      quantity: '1',
    }]);
  }

  async function submitService() {
    const numericCharge = Number(serviceCharge);
    if (!description.trim()) {
      setError('Enter a description of the service.');
      return;
    }
    if (!serviceCharge.trim() || !Number.isFinite(numericCharge) || numericCharge < 0) {
      setError('Enter a valid service charge.');
      return;
    }
    if (materials.some((item) => (
      !Number.isFinite(Number(item.quantity))
      || Number(item.quantity) <= 0
      || Number(item.quantity) > item.available
    ))) {
      setError('Enter material quantities greater than zero and within the available stock.');
      return;
    }

    setBusy(true);
    setError('');
    try {
      await apiRequest('/services', {
        method: 'POST',
        body: jsonBody({
          description: description.trim(),
          serviceCharge: numericCharge,
          materials: materials.map((item) => ({
            productId: item.productId,
            variantId: item.variantId,
            quantity: Number(item.quantity),
          })),
        }),
      });
      setEditor(false);
      setLoading(true);
      await load();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not record this service.');
    } finally {
      setBusy(false);
    }
  }

  const totalIncome = services.reduce((sum, service) => sum + service.serviceCharge, 0);
  const totalProfit = services.reduce((sum, service) => sum + service.serviceCharge - service.materialCost, 0);

  return (
    <Page
      title="Services"
      subtitle="Record service income and the materials used without creating product sales."
      action={<Button title={busy ? 'Working…' : '+ New service'} onPress={() => void startNewService()} small disabled={busy} />}
    >
      {error ? <Notice>{error}</Notice> : null}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 9 }}>
        <Stat label="Service income" value={loading ? '—' : <MoneyText value={totalIncome} />} />
        <Stat label="Service profit" value={loading ? '—' : <MoneyText value={totalProfit} />} accent={colors.green} />
        <Stat label="Services recorded" value={loading ? '—' : String(services.length)} accent="#8067d7" />
      </View>
      <Card>
        <SectionTitle>Service history</SectionTitle>
        {loading ? <Empty>Loading services…</Empty> : services.length ? services.map((service) => (
          <View key={service._id} style={{ borderBottomWidth: 1, borderBottomColor: '#eef1f5', paddingBottom: 8 }}>
            <Row
              title={service.description}
              detail={`${service.serviceReference} · ${shortDate(service.serviceDate)} · Paid`}
              right={<MoneyText value={service.serviceCharge} />}
            />
            <Text style={{ color: colors.muted, fontSize: 10 }}>
              Materials: <MoneyText value={service.materialCost} /> · Profit: <MoneyText value={service.serviceCharge - service.materialCost} />
            </Text>
            {service.materials.length ? (
              <Text style={{ color: colors.muted, fontSize: 10, marginTop: 4 }}>
                {service.materials.map((item) => `${item.sku} × ${item.quantity}`).join(' · ')}
              </Text>
            ) : null}
          </View>
        )) : <Empty>No services have been recorded yet.</Empty>}
      </Card>
      <Modal visible={editor} animationType="slide" onRequestClose={() => setEditor(false)}>
        <Page title="New service" subtitle="Enter one service charge and the products consumed as materials.">
          {error ? <Notice>{error}</Notice> : null}
          <Field
            label="Service description"
            value={description}
            onChangeText={setDescription}
            placeholder="Describe the service provided"
            multiline
            required
          />
          <Field
            label="Service charge (ETB)"
            value={serviceCharge}
            onChangeText={setServiceCharge}
            keyboardType="decimal-pad"
            required
          />
          <SelectField
            label="Material product variant"
            value={selection}
            options={options.map(({ key, product, variant }) => ({
              value: key,
              label: `${product.name} · ${variantLabel(variant)} · ${variant.quantity} in stock`,
            }))}
            onChange={setSelection}
          />
          <Button title="Add material" secondary onPress={addMaterial} />
          <Card>
            <SectionTitle>Materials used ({materials.length})</SectionTitle>
            {materials.length ? materials.map((item, index) => (
              <View key={item.variantId} style={{ gap: 7, borderBottomWidth: 1, borderBottomColor: '#eef1f5', paddingBottom: 10 }}>
                <Row title={item.productName} detail={`${item.variantName} · ${item.sku} · ${item.available} available`}>
                  <Text style={{ color: colors.muted, fontSize: 10 }}>
                    <MoneyText value={item.costPrice} /> cost each
                  </Text>
                </Row>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                  <View style={{ flex: 1 }}>
                    <Field
                      label="Quantity used"
                      value={item.quantity}
                      onChangeText={(quantity) => setMaterials((current) => current.map((entry, at) => (
                        at === index ? { ...entry, quantity } : entry
                      )))}
                      keyboardType="decimal-pad"
                    />
                  </View>
                  <Button title="Remove" danger small onPress={() => setMaterials((current) => current.filter((_, at) => at !== index))} />
                </View>
              </View>
            )) : <Empty>No materials selected. You can record a service without materials.</Empty>}
          </Card>
          <Card>
            <Row title="Service charge" right={<MoneyText value={Number.isFinite(charge) ? charge : 0} />} />
            <Row title="Material cost" right={<Text>− <MoneyText value={materialCost} /></Text>} />
            <Row title="Estimated service profit" right={<MoneyText value={(Number.isFinite(charge) ? charge : 0) - materialCost} />} />
            <Text style={{ color: colors.muted, fontSize: 10 }}>Services are recorded as paid; no VAT is added.</Text>
          </Card>
          <Button title={busy ? 'Recording…' : 'Complete service'} onPress={() => void submitService()} disabled={busy} />
          <Button title="Cancel" secondary onPress={() => setEditor(false)} />
        </Page>
      </Modal>
    </Page>
  );
}
